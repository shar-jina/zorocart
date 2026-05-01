const mongoose = require('mongoose');
require('dotenv').config();

const CONNECTION_STRING = "mongodb+srv://sharjina:sharj@cluster0.siovpga.mongodb.net/zorocart?retryWrites=true&w=majority&appName=Cluster0";

const adminSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }
});

const Admin = mongoose.model('Admin', adminSchema);

async function checkAdmins() {
  try {
    await mongoose.connect(CONNECTION_STRING);
    console.log("Connected to DB");
    const admins = await Admin.find({});
    console.log("Admins found:", admins.length);
    admins.forEach(a => console.log("- " + a.email));
    process.exit(0);
  } catch (err) {
    console.error("Error:", err);
    process.exit(1);
  }
}

checkAdmins();
