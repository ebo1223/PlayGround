const http = require('http');
const fs = require('fs');
const path = require('path');

http.createServer((req, res) => {
  const file = req.url === '/' ? 'index.html' : req.url.slice(1).split('?')[0];
  const target = path.join(__dirname, file);
  fs.readFile(target, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.end(data);
  });
}).listen(3002, '0.0.0.0', () => console.log('Rally Champions: http://localhost:3002'));
