const express = require('express');
const router = express.Router();
const axios = require('axios'); // You'll need to install this package: npm install axios
const crypto = require('crypto');

// Add these constants at the top of your file
const CLIENT_ID = '';
const CLIENT_SECRET = '';
const REDIRECT_URI = 'http://localhost:3000/oauth2/callback';
const SALESFORCE_AUTH_URL = 'https://login.salesforce.com/services/oauth2/authorize';
const SALESFORCE_TOKEN_URL = 'https://login.salesforce.com/services/oauth2/token';


// Function to generate a random string for PKCE
function generateRandomString(length) {
    return crypto.randomBytes(length).toString('hex');
  }
  
  // Function to create code challenge from code verifier
  function createCodeChallenge(codeVerifier) {
    const base64Digest = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64');
    return base64Digest
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }
  
  // New route to initiate authentication
  router.get('/login', function(req, res) {
    const codeVerifier = generateRandomString(32);
    const codeChallenge = createCodeChallenge(codeVerifier);
  
    // Store the code verifier in the session
    req.session.codeVerifier = codeVerifier;
  
    const authUrl = `${SALESFORCE_AUTH_URL}?` +
      `client_id=${CLIENT_ID}&` +
      `redirect_uri=${encodeURIComponent(REDIRECT_URI)}&` +
      `response_type=code&` +
      `scope=${encodeURIComponent('full refresh_token offline_access')}&` +
      `code_challenge=${codeChallenge}&` +
      `code_challenge_method=S256`;
  
    res.redirect(authUrl);
  });



router.get('/callback', async function(req, res, next) {
  const code = req.query.code;
  const codeVerifier = req.session.codeVerifier;
  
  if (code) {
    try {
      // Exchange the authorization code for tokens
      const response = await axios.post(SALESFORCE_TOKEN_URL, null, {
        params: {
          grant_type: 'authorization_code',
          client_id: CLIENT_ID,
          client_secret: CLIENT_SECRET,
          redirect_uri: REDIRECT_URI,
          code: code,
          code_verifier: codeVerifier
        }
      });

      const { access_token, refresh_token } = response.data;

      console.log('Access Token:', access_token);
      console.log('Refresh Token:', refresh_token);

      // TODO: Securely store these tokens

      res.send('OAuth2 callback processed successfully. Check server logs for tokens.');
    } catch (error) {
      console.error('Error exchanging code for tokens:', error.response ? error.response.data : error.message);
      res.status(500).send('Error processing OAuth2 callback');
    }
  } else {
    res.status(400).send('Authorization code not received');
  }
});

module.exports = router;