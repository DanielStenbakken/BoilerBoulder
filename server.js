const express = require('express');
const app = express();

app.use(express.static('public'));

app.get('/', (req, res) => {
    res.send('hello');
});

app.listen(3000, () => {
    console.log('listening on http://localhost:3000');
});

