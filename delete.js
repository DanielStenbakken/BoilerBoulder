const storage = require('./storageFunctions');
const fs = require('fs/promises');
const path = require('path');

const { addSubmission } = require('./storageFunctions');
const { updateStatus } = require('./storageFunctions');

const FILE = path.join(__dirname, 'data', 'submissions.json');
const VIDEO_FOLDER = path.join(__dirname, 'videos');

// run this with node test.js to delete submissions and videos

async function main() {
    // deletes submissions.json
    await fs.rm(FILE, { force: true });

    // deletes the videos folder, which deletes everything inside of it, and then creates an empty videos folder
    await fs.rm(VIDEO_FOLDER, { recursive: true, force: true });
    //await fs.mkdir(VIDEO_FOLDER, { recursive: true });
}

main();