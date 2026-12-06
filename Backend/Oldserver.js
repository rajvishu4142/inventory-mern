// const app = require('express');
// const mongoose = require('mongoose');
// const cors = require('cors');

// app.use(cors());
// app.use(express.json());

mongoose.connect('mongodb://127.0.0.1:27017/Inventory').then(() => {
    console.log("Database Connected")
    app.listen(5000);
}).catch((err) => {
    console.log(err);
});


// // Model ->User
// const users = mongoose.model('user', {
//     unm: String,
//     psw: String,
// });

// app.post('/user', async (req, res) => {
//     const newuser = new users([{ unm: req.body.text }, { psw: req.body.text }]);
//     await newuser.save();
//     res.send(newuser);
// });


// app.get('/user', async (req, res) => {
//     const user = await user.find();
//     res.send(user);
// });