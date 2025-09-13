// client.js
const axios = require('axios');

// base URL
const BASE = process.env.BASE || 'http://localhost:3000';

// 1) Get all books — Using an "async callback style" (we simulate an async callback function)
function getAllBooksCallback(callback) {
  axios.get(`${BASE}/books`)
    .then(resp => callback(null, resp.data))
    .catch(err => callback(err));
}

// demonstration call
getAllBooksCallback((err, data) => {
  if (err) {
    console.error('getAllBooksCallback error:', err.message);
  } else {
    console.log('=== getAllBooksCallback result ===');
    console.log(data);
  }
});

// 2) Search by ISBN — Using Promises
function searchByISBN(isbn) {
  return axios.get(`${BASE}/books/isbn/${encodeURIComponent(isbn)}`)
    .then(resp => resp.data)
    .catch(err => { throw err; });
}

// call it
searchByISBN('9780140449136')
  .then(book => {
    console.log('=== searchByISBN (Promise) result ===');
    console.log(book);
  })
  .catch(err => {
    console.error('searchByISBN error:', err.response ? err.response.data : err.message);
  });

// 3) Search by Author — Using Promises (.then chain)
function searchByAuthor(author) {
  return axios.get(`${BASE}/books/author/${encodeURIComponent(author)}`);
}

searchByAuthor('Homer')
  .then(resp => {
    console.log('=== searchByAuthor result ===');
    console.log(resp.data);
  })
  .catch(err => {
    console.error('searchByAuthor error:', err.response ? err.response.data : err.message);
  });

// 4) Search by Title — Using async/await
async function searchByTitle(title) {
  try {
    const resp = await axios.get(`${BASE}/books/title/${encodeURIComponent(title)}`);
    console.log('=== searchByTitle (async/await) result ===');
    console.log(resp.data);
  } catch (err) {
    console.error('searchByTitle error:', err.response ? err.response.data : err.message);
  }
}

(async () => {
  await new Promise(r => setTimeout(r, 500)); // small delay to let previous logs print nicer
  await searchByTitle('Odyssey');
})();
