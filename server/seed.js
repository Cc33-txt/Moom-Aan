const { connectDB } = require('./db');
const Book = require('./models/Book');
const books = require('./data/books');

async function seed() {
  await connectDB();
  await Book.deleteMany({});
  await Book.insertMany(books);
  console.log(`ใส่หนังสือ ${books.length} เล่มแล้ว`);
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});