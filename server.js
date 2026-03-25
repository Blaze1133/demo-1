const http = require('http');
const fs = require('fs');
const path = require('path');
const https = require('https');
require('dotenv').config();

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_API_URL = 'api.groq.com';

const mimeTypes = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    // Handle API proxy requests
    if (req.url === '/api/chat' && req.method === 'POST') {
        console.log('Received chat request');
        let body = '';
        
        req.on('data', chunk => {
            body += chunk.toString();
        });

        req.on('end', () => {
            const requestData = JSON.parse(body);
            console.log('Request data:', JSON.stringify(requestData, null, 2));
            
            const postData = JSON.stringify(requestData);
            
            const options = {
                hostname: GROQ_API_URL,
                path: '/openai/v1/chat/completions',
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${GROQ_API_KEY}`,
                    'Content-Length': Buffer.byteLength(postData)
                }
            };
            
            console.log('Calling Groq API at:', options.hostname + options.path);

            const groqReq = https.request(options, (groqRes) => {
                let responseData = '';

                groqRes.on('data', (chunk) => {
                    responseData += chunk;
                });

                groqRes.on('end', () => {
                    console.log('Groq API Response Status:', groqRes.statusCode);
                    console.log('Groq API Response:', responseData.substring(0, 200));
                    res.writeHead(groqRes.statusCode, { 'Content-Type': 'application/json' });
                    res.end(responseData);
                });
            });

            groqReq.on('error', (error) => {
                console.error('Error calling Groq API:', error);
                console.error('Error details:', error.message);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Failed to connect to AI service', details: error.message }));
            });

            groqReq.write(postData);
            groqReq.end();
        });

        return;
    }

    // Serve static files
    let filePath = '.' + req.url;
    if (filePath === './') {
        filePath = './index.html';
    }

    const extname = String(path.extname(filePath)).toLowerCase();
    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/html' });
                res.end('<h1>404 - File Not Found</h1>', 'utf-8');
            } else {
                res.writeHead(500);
                res.end('Server Error: ' + error.code);
            }
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

const PORT = 3002;
server.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}/`);
    console.log('Chatbot is connected to Groq API');
});
