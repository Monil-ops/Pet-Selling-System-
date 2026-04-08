const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// ===== MongoDB =====
mongoose.connect('mongodb://127.0.0.1:27017/petcare')
.then(() => console.log('MongoDB Connected'));

// ===== Category Schema =====
const CategorySchema = new mongoose.Schema({
  categoryId: String,
  categoryName: String,
  photo: String
});
const Category = mongoose.model('Category', CategorySchema);

// ===== Product Schema =====
const Product = mongoose.model('Product', {
  category: String,
  pname: String,
  pdesc: String,
  price: Number,
  qty: Number,
  date: String,
  photo: String
});

// ===== Multer =====
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// ========== Category & Product APIs ==========

app.post('/api/category', upload.single('photo'), async (req, res) => {
  await Category.create({
    categoryId: req.body.categoryId,
    categoryName: req.body.categoryName,
    photo: req.file ? req.file.filename : ''
  });
  res.json({ message: 'Category Added' });
});

app.get('/api/category', async (req, res) => {
  res.json(await Category.find());
});

app.delete('/api/category/:id', async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

app.post('/api/product', upload.single('photo'), async (req, res) => {
  await Product.create({
    category: req.body.category,
    pname: req.body.pname,
    pdesc: req.body.pdesc,
    price: req.body.price,
    qty: req.body.qty,
    date: req.body.date,
    photo: req.file ? req.file.filename : ''
  });
  res.json({ message: 'Product Added' });
});

app.get('/api/product', async (req, res) => {
  res.json(await Product.find());
});

// ===== Order Schema & APIs =====
const Order = mongoose.model('Order', new mongoose.Schema({
  items: [{ pname: String, price: Number, qty: Number }],
  customer: { name: String, phone: String, address: String, city: String, pincode: String, paymentMethod: String },
  total: Number,
  date: { type: Date, default: Date.now }
}));

app.post('/api/order', async (req, res) => {
  const newOrder = new Order(req.body);
  await newOrder.save();
  res.json({ message: "Order Saved Successfully", order: newOrder });
});

app.get('/api/order', async (req, res) => {
  res.json(await Order.find().sort({ date: -1 }));
});

// ================= USER AUTH (SIMPLE) =================

// Removed: const bcrypt = require('bcryptjs'); 

const UserSchema = new mongoose.Schema({
  firstName: String,
  lastName: String,
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});
const User = mongoose.model('User', UserSchema);

// 📝 SIGN UP (Plain Text)
app.post('/api/signup', async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    // Saving password exactly as it comes from the user
    const newUser = new User({
      firstName,
      lastName,
      email,
      password: password 
    });

    await newUser.save();
    res.status(201).json({ message: 'Account created successfully!' });
  } catch (err) {
    res.status(500).json({ message: 'Server error during signup' });
  }
});

// 🔑 SIGN IN (Plain Text)
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Search for user with both email and password matching
    const user = await User.findOne({ email: email, password: password });

    if (!user) {
      return res.status(401).json({ message: 'Invalid Email or Password' });
    }

    res.json({ 
      message: 'Login successful', 
      user: { id: user._id, name: user.firstName, email: user.email } 
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error during login' });
  }
});

// ===== Server =====
app.listen(3000, () => console.log('Server started on port 3000'));