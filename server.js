const express = require('express');
const app = express();
const PORT = 3001; // Changed from 3000 to 3001

// Serve static files from the public directory
app.use(express.static('public'));

// Route to serve the main page
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

// API endpoint to process real estate data
app.get('/api/real-estate-agents', (req, res) => {
  // In a real implementation, this would process the data
  // For now, we'll just send a sample response
  res.json({
    message: 'Real estate agents data processing endpoint',
    status: 'success'
  });
});

app.listen(PORT, () => {
  console.log('Server is running on port ' + PORT);
});