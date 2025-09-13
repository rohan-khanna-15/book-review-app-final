// server.js
const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const {
  books, users, getAllBooks, getBookByISBN,
  searchBooksByAuthor, searchBooksByTitle, uuidv4
} = require('./data');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey';
const SESSION_SECRET = process.env.SESSION_SECRET || 'sessionsecret';

app.use(bodyParser.json());
app.use(cors());

// simple session middleware (in-memory) for the lab
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false } // secure: true requires HTTPS
}));

// --- Helper middlewares ---
function requireSession(req, res, next) {
  if (req.session && req.session.userId) return next();
  return res.status(401).json({ error: 'Session required' });
}

function requireJWT(req, res, next) {
  const auth = req.headers['authorization'];
  if (!auth) return res.status(401).json({ error: 'Missing Authorization header' });
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ error: 'Invalid Authorization header format' });
  const token = parts[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload; // { userId, username }
    return next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Combined middleware: allow either session or valid JWT
function requireAuthEither(req, res, next) {
  if (req.session && req.session.userId) {
    req.user = { userId: req.session.userId, username: req.session.username };
    return next();
  }
  return requireJWT(req, res, next);
}

// --- Public endpoints ---
// Task 1: Get the book list available in the shop.
app.get('/books', (req, res) => {
  const list = getAllBooks();
  res.json({ books: list });
});

// Task 2: Get the books based on ISBN.
app.get('/books/isbn/:isbn', (req, res) => {
  const isbn = req.params.isbn;
  const book = getBookByISBN(isbn);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  res.json(book);
});

// Task 3: Get all books by Author.
app.get('/books/author/:author', (req, res) => {
  const author = req.params.author;
  const result = searchBooksByAuthor(author);
  res.json({ books: result });
});

// Task 4: Get all books based on Title.
app.get('/books/title/:title', (req, res) => {
  const title = req.params.title;
  const result = searchBooksByTitle(title);
  res.json({ books: result });
});

// Task 5: Get book Review (returns reviews object)
app.get('/books/:isbn/reviews', (req, res) => {
  const book = getBookByISBN(req.params.isbn);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  // convert reviews map to array with owner info
  const arr = Object.entries(book.reviews).map(([userId, review]) => ({
    userId, reviewId: review.reviewId, rating: review.rating, comment: review.comment
  }));
  res.json({ reviews: arr });
});

// --- Authentication endpoints ---
// Task 6: Register New user
app.post('/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'username and password required' });
  if (users[username]) return res.status(409).json({ error: 'User already exists' });
  const pwHash = await bcrypt.hash(password, 10);
  const id = uuidv4();
  users[username] = { id, username, passwordHash: pwHash };
  return res.json({ message: 'Registered', userId: id, username });
});

// Task 7: Login as Registered user (returns session + JWT)
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = users[username];
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

  // create session
  req.session.userId = user.id;
  req.session.username = user.username;

  // create JWT
  const token = jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '2h' });

  res.json({ message: 'Logged in', token, session: true });
});

// optional logout
app.post('/logout', (req, res) => {
  req.session.destroy(() => {});
  res.json({ message: 'Logged out' });
});

// --- Registered user endpoints: add/modify/delete review ---
// Task 8: Add or Modify a book review (only logged-in users; modify only their own)
app.put('/books/:isbn/review', requireAuthEither, (req, res) => {
  const { isbn } = req.params;
  const { rating, comment } = req.body;
  if (!rating && !comment) return res.status(400).json({ error: 'Provide rating or comment' });
  const book = getBookByISBN(isbn);
  if (!book) return res.status(404).json({ error: 'Book not found' });

  const userId = req.user.userId;
  // If user already has a review, update it; otherwise create
  if (book.reviews[userId]) {
    book.reviews[userId].rating = rating ?? book.reviews[userId].rating;
    book.reviews[userId].comment = comment ?? book.reviews[userId].comment;
    return res.json({ message: 'Review updated', review: book.reviews[userId] });
  } else {
    const reviewId = uuidv4();
    book.reviews[userId] = { reviewId, rating, comment };
    return res.json({ message: 'Review added', review: book.reviews[userId] });
  }
});

// Task 9: Delete book review added by that particular user
app.delete('/books/:isbn/review', requireAuthEither, (req, res) => {
  const { isbn } = req.params;
  const book = getBookByISBN(isbn);
  if (!book) return res.status(404).json({ error: 'Book not found' });
  const userId = req.user.userId;
  if (!book.reviews[userId]) return res.status(404).json({ error: 'No review by this user' });
  delete book.reviews[userId];
  return res.json({ message: 'Review deleted' });
});

// Health
app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`Book Review API listening on port ${PORT}`);
});
