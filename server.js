const express = require('express');
const app = express();
const path = require('path');

const { readSubmissions } = require('./storageFunctions');
const { addSubmission } = require('./storageFunctions');
const { updateStatus } = require('./storageFunctions');
const { getSubmissionsOfStatus } = require('./storageFunctions');
const { validateSubmission } = require('./storageFunctions');

const FILE = path.join(__dirname, 'data', 'submissions.json');

app.use(express.static('public'));

app.get('/api/videos', async (req, res) => {
    try {
        const toDisplay = await getSubmissionsOfStatus(FILE, 'pendingApproval');

        if (!toDisplay.ok) {
            return res.status(500).json({error: 'could not load videos due to unexpected error'});
        }

        res.json(toDisplay.statusArray);
    } catch (error) {
        console.error("Error in /api/videos: ", error.message);
        res.status(500).json({ error: 'server error' });
    }
});

app.listen(3000, () => {
    console.log('listening on http://localhost:3000');
});

