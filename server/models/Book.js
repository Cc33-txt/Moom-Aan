const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  title: { type: String, required: true },
  author: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  listPrice: { type: Number, required: true },
  pages: { type: Number, required: true },
  description: { type: String, required: true },
});

module.exports = mongoose.model('Book', bookSchema);