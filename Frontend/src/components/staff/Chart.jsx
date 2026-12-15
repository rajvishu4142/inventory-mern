import { useEffect, useMemo, useState } from 'react';
import { apiFetch } from '../../apiFetch';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

const API_URL = 'https://inventory-mern-i29q.onrender.com/api/sales';

const COLORS = ['#0f766e', '#14b8a6', '#f59e0b', '#6366f1', '#ef4444'];

const formatDateKey = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const cardStyle = {
    background: 'var(--pclr)',
    border: '1px solid #cbd5e1',
    borderRadius: '12px',
    padding: '18px',
    boxShadow: '0 4px 6px -1px rgba(15, 118, 110, 0.08)',
};

export default function Chart() {
    const [salesList, setSalesList] = useState([]);
    const [timeframe, setTimeframe] = useState('weekly'); // weekly | monthly | yearly
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    const role = sessionStorage.getItem('role') || 'staff';
    const isAdmin = role === 'admin';
    const loggedInName = (sessionStorage.getItem('name') || '').trim().toLowerCase();

    useEffect(() => {
        let isMounted = true;

        const loadChartData = async () => {
            try {
                const response = await apiFetch(API_URL);
                const data = await response.json();
                if (!response.ok) throw new Error(data.message || 'Unable to load chart data.');

                const allSales = Array.isArray(data) ? data : data.sales || data.sale || [];

                // Admin sees all, Staff sees only their own
                const userSales = isAdmin
                    ? allSales
                    : allSales.filter((sale) => {
                        const creator = (
                            (typeof sale.createdBy === 'string' ? sale.createdBy : sale.createdBy?.name) ||
                            sale.name ||
                            ''
                        )
                            .trim()
                            .toLowerCase();
                        return creator === loggedInName;
                    });

                if (isMounted) {
                    setSalesList(userSales);
                    setError('');
                }
            } catch (err) {
                console.error('Chart fetch error:', err);
                if (isMounted) setError('Unable to load sales charts.');
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        loadChartData();
        return () => {
            isMounted = false;
        };
    }, [isAdmin, loggedInName]);

    // 1. Sales Trends Data (Weekly / Monthly / Yearly)
    const trendData = useMemo(() => {
        const now = new Date();

        if (timeframe === 'weekly') {
            const days = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(now.getDate() - i);
                days.push({
                    key: formatDateKey(d),
                    label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
                    sales: 0,
                    bills: 0,
                });
            }
            salesList.forEach((sale) => {
                const d = new Date(sale.saleDate);
                if (Number.isNaN(d.getTime())) return;
                const bucket = days.find((day) => day.key === formatDateKey(d));
                if (bucket) {
                    bucket.sales += Number(sale.totalAmount) || 0;
                    bucket.bills += 1;
                }
            });
            return days;
        }

        if (timeframe === 'monthly') {
            const months = [];
            for (let i = 5; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                months.push({
                    key: `${d.getFullYear()}-${d.getMonth()}`,
                    label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
                    sales: 0,
                    bills: 0,
                });
            }
            salesList.forEach((sale) => {
                const d = new Date(sale.saleDate);
                if (Number.isNaN(d.getTime())) return;
                const key = `${d.getFullYear()}-${d.getMonth()}`;
                const bucket = months.find((m) => m.key === key);
                if (bucket) {
                    bucket.sales += Number(sale.totalAmount) || 0;
                    bucket.bills += 1;
                }
            });
            return months;
        }

        // Yearly
        const yearMap = {};
        salesList.forEach((sale) => {
            const d = new Date(sale.saleDate);
            if (Number.isNaN(d.getTime())) return;
            const y = String(d.getFullYear());
            if (!yearMap[y]) yearMap[y] = { key: y, label: y, sales: 0, bills: 0 };
            yearMap[y].sales += Number(sale.totalAmount) || 0;
            yearMap[y].bills += 1;
        });
        return Object.values(yearMap).sort((a, b) => a.key.localeCompare(b.key));
    }, [salesList, timeframe]);

    // 2. Category Sales (Pie Chart)
    const categoryData = useMemo(() => {
        const map = {};
        salesList.forEach((sale) => {
            if (Array.isArray(sale.items) && sale.items.length > 0) {
                sale.items.forEach((item) => {
                    const cat = item.category || item.productName || 'General';
                    map[cat] = (map[cat] || 0) + (Number(item.subtotal || item.price) || 0);
                });
            } else {
                const cat = sale.category || 'General Sales';
                map[cat] = (map[cat] || 0) + (Number(sale.totalAmount) || 0);
            }
        });
        return Object.entries(map).map(([name, value]) => ({ name, value }));
    }, [salesList]);

    // 3. Peak Sales Hours (Bar Chart)
    const peakHoursData = useMemo(() => {
        const hours = Array.from({ length: 13 }, (_, i) => {
            const h = i + 9; // 9 AM to 9 PM
            const label = h === 12 ? '12 PM' : h > 12 ? `${h - 12} PM` : `${h} AM`;
            return { hour: h, label, sales: 0 };
        });

        salesList.forEach((sale) => {
            const d = new Date(sale.saleDate);
            if (Number.isNaN(d.getTime())) return;
            const bucket = hours.find((b) => b.hour === d.getHours());
            if (bucket) bucket.sales += Number(sale.totalAmount) || 0;
        });

        return hours;
    }, [salesList]);

    // 4. Payment Mode Split (UPI / Cash / Card)
    const paymentSplit = useMemo(() => {
        const totals = { UPI: 0, Cash: 0, Card: 0 };
        salesList.forEach((sale) => {
            const mode = (sale.paymentMethod || sale.paymentMode || 'Cash').toLowerCase();
            const amt = Number(sale.totalAmount) || 0;
            if (mode.includes('upi')) totals.UPI += amt;
            else if (mode.includes('card')) totals.Card += amt;
            else totals.Cash += amt;
        });

        const grandTotal = totals.UPI + totals.Cash + totals.Card || 1;
        return [
            { name: 'UPI', amount: totals.UPI, percent: Math.round((totals.UPI / grandTotal) * 100), color: '#0f766e' },
            { name: 'Cash', amount: totals.Cash, percent: Math.round((totals.Cash / grandTotal) * 100), color: '#f59e0b' },
            { name: 'Card', amount: totals.Card, percent: Math.round((totals.Card / grandTotal) * 100), color: '#6366f1' },
        ];
    }, [salesList]);

    if (error) return <div className="alert alert-danger">{error}</div>;
    if (isLoading) return <div style={{ textAlign: 'center', padding: '50px', color: '#64748b' }}>Loading charts...</div>;

    return (
        <div className="mainchart" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '20px', width: '100%', marginTop: '20px', }}>
            {/* 1. Sales Trends (Area Chart) */}
            <div className="smallchart" style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h4 style={{ margin: 0, color: '#115e59' }}>
                        {isAdmin ? 'Store Sales Trend' : 'My Sales Trend'}
                    </h4>
                    <div style={{ display: 'flex', gap: '6px' }}>
                        {['weekly', 'monthly', 'yearly'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setTimeframe(tab)}
                                style={{
                                    padding: '4px 10px',
                                    fontSize: '12px',
                                    borderRadius: '6px',
                                    border: '1px solid #0f766e',
                                    cursor: 'pointer',
                                    textTransform: 'capitalize',
                                    background: timeframe === tab ? '#0f766e' : '#ffffff',
                                    color: timeframe === tab ? '#ffffff' : '#0f766e',
                                }}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                </div>
                <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                        <AreaChart data={trendData}>
                            <defs>
                                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#0f766e" stopOpacity={0.35} />
                                    <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                            <XAxis dataKey="label" fontSize={12} stroke="#64748b" />
                            <YAxis fontSize={12} stroke="#64748b" />
                            <Tooltip
                                formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Sales']}
                            />
                            <Area
                                type="monotone"
                                dataKey="sales"
                                stroke="#0f766e"
                                strokeWidth={2.5}
                                fill="url(#salesGrad)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 2. Category Sales (Pie / Donut Chart) */}
            <div className="smallchart" style={cardStyle}>
                <h4 style={{ margin: '0 0 12px', color: '#115e59' }}>Category Sales</h4>
                <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                        <PieChart>
                            <Pie
                                data={categoryData}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={85}
                                paddingAngle={4}
                            >
                                {categoryData.map((_, idx) => (
                                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip formatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 3. Peak Sales Hours (Bar Chart) */}
            <div className="smallchart" style={cardStyle}>
                <h4 style={{ margin: '0 0 12px', color: '#115e59' }}>Peak Sales Hours</h4>
                <div style={{ width: '100%', height: 250 }}>
                    <ResponsiveContainer>
                        <BarChart data={peakHoursData}>
                            <CartesianGrid strokeDasharray="4 4" stroke="#e2e8f0" />
                            <XAxis dataKey="label" fontSize={11} stroke="#64748b" />
                            <YAxis fontSize={12} stroke="#64748b" />
                            <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Sales']} />
                            <Bar dataKey="sales" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 4. Payment Mode Split (Segment Chart) */}
            <div className="smallchart" style={cardStyle}>
                <h4 style={{ margin: '0 0 16px', color: '#115e59' }}>Payment Mode Split</h4>

                {/* Segmented Bar */}
                <div
                    style={{
                        display: 'flex',
                        height: '24px',
                        width: '100%',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        background: '#e2e8f0',
                        marginBottom: '20px',
                    }}
                >
                    {paymentSplit.map((mode) => (
                        <div
                            key={mode.name}
                            style={{
                                width: `${mode.percent}%`,
                                background: mode.color,
                                transition: 'width 0.3s ease',
                            }}
                            title={`${mode.name}: ${mode.percent}%`}
                        />
                    ))}
                </div>

                {/* Breakdown List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {paymentSplit.map((mode) => (
                        <div
                            key={mode.name}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span
                                    style={{
                                        width: '12px',
                                        height: '12px',
                                        borderRadius: '3px',
                                        background: mode.color,
                                        display: 'inline-block',
                                    }}
                                />
                                <strong>{mode.name}</strong>
                            </div>
                            <span style={{ color: '#475569' }}>
                                ₹{mode.amount.toLocaleString('en-IN')} ({mode.percent}%)
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}