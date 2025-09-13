// data.js
const { v4: uuidv4 } = require('uuid');

let books = {
  // ISBN as key
  "9780140449136": {
    isbn: "9780140449136",
    title: "Meditations",
    author: "Marcus Aurelius",
    reviews: {
      // userId: {rating: X, comment: "...", reviewId: "..." }
    }
  },
  "9780140449266": {
    isbn: "9780140449266",
    title: "The Odyssey",
    author: "Homer",
    reviews: {}
  },
  "9780590353427": {
    isbn: "9780590353427",
    title: "Harry Potter and the Sorcerer's Stone",
    author: "J. K. Rowling",
    reviews: {}
  },
  "9780261103573": {
    isbn: "9780261103573",
    title: "The Lord of the Rings",
    author: "J. R. R. Tolkien",
    reviews: {}
  }
};

// In-memory users: username -> { id, username, passwordHash }
let users = {
  // will be filled on registration
};

// Helper to return an array of books with basic fields
function getAllBooks() {
  return Object.values(books).map(b => ({
    isbn: b.isbn, title: b.title, author: b.author
  }));
}

function getBookByISBN(isbn) {
  return books[isbn] || null;
}

function searchBooksByAuthor(author) {
  const q = author.toLowerCase();
  return Object.values(books).filter(b => b.author.toLowerCase().includes(q));
}

function searchBooksByTitle(title) {
  const q = title.toLowerCase();
  return Object.values(books).filter(b => b.title.toLowerCase().includes(q));
}

module.exports = {
  books,
  users,
  getAllBooks,
  getBookByISBN,
  searchBooksByAuthor,
  searchBooksByTitle,
  uuidv4
};
