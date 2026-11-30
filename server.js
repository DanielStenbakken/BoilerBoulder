const express = require('express');
const app = express();
const path = require('path');
const fsNotPromises = require('fs');

const VIDEO_FOLDER = path.join(__dirname, 'videos');

// if the video folder does not exist yet, it makes one, if it does exist, nothing happens
fsNotPromises.mkdirSync(VIDEO_FOLDER, { recursive: true });

const multer = require('multer');
const fs = require('fs/promises');




const crypto = require('crypto');


// create functions for multer to use, such as specifying destination and choosing a custom filename
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, VIDEO_FOLDER);
    },
    filename: (req, file, cb) => {
        // prevent people from uploading non video file types
        const allowedFileTypes = ['.mp4', '.mov', '.m4v', '.webm', '.avi', '.mkv', '.3gp', '.wmv', '.mpg', '.mpeg'];
        const extname = path.extname(file.originalname).toLowerCase();

        if (!allowedFileTypes.includes(extname)) {
            const typeError = new Error(extname + ' is not a valid fileType');
            typeError.code = 'INVALID_FILE_TYPE';
            return cb(typeError);
        }
        const submissionId = crypto.randomUUID();
        req.submissionId = submissionId;
        cb(null, submissionId + path.extname(file.originalname).toLowerCase());
    }
});

const multerUpload = multer({
    storage: storage,
    //limit of 600mb for video upload
    limits: {fileSize: 600 * 1024 * 1024 }
});


const { readSubmissions } = require('./storageFunctions');
const { addSubmission } = require('./storageFunctions');
const { updateStatus } = require('./storageFunctions');
const { getSubmissionsOfStatus } = require('./storageFunctions');
const { validateSubmission } = require('./storageFunctions');
const { getSubmissionsOfProblemName } = require('./storageFunctions');
const { error } = require('console');

const FILE = path.join(__dirname, 'data', 'submissions.json');

app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));

app.get('/api/videos', async (req, res) => {
    try {
        const problemName = req.query.problemName;
        const toDisplay = await getSubmissionsOfProblemName(FILE, 'approved', problemName);

        if (!toDisplay.ok) {
            return res.status(500).json({error: 'could not load videos due to unexpected error'});
        }

        res.json(toDisplay.problemNameArray);
    } catch (error) {
        console.error("Error in /api/videos: ", error.message);
        res.status(500).json({ error: 'server error' });
    }
});

app.get('/videos/:id', async (req, res) => {
    try {
        const matchingId = req.params.id;

        const submissionsObject = await getSubmissionsOfStatus(FILE, 'approved');

        if (!submissionsObject.ok) {
            return res.status(404).json({error: 'could not load videos due to unexpected error'});
        }

        const submissionsArray = submissionsObject.statusArray;

        let matchingSubmission = null;

        for (const currentSubmission of submissionsArray) {
            if (currentSubmission.id === matchingId) {
                matchingSubmission = currentSubmission;
                break;
            }
        }

        if (matchingSubmission === null) {
            console.error("Could not find submission from id");
            return res.status(500).json({error: 'could not find submission from id'});
        }

        const videoPath = path.join(VIDEO_FOLDER, matchingSubmission.fileName);

        res.sendFile(videoPath);
    } catch (error) {
        console.error("Error loading video from video folder");
        res.status(500).json({error: 'could not load video from video folder'});
    }

});

app.post('/submit', multerUpload.single('video'), async (req, res) => {
    if (!req.file) {
        res.status(400);
        return res.send("No video file chosen");
    }

    console.log(req.body);
    console.log(req.file);

    // build a submission with grade converted from a string to a number
    const numGrade = Number(req.body.grade);

    // generated in the multer filename function
    const id = req.submissionId;
    const fileName = req.file.filename;

    const builtSubmission = {
        "id": id,
        "climberName": req.body.climberName,
        "problemName": req.body.problemName,
        "grade": numGrade,
        "fileName": fileName
    }

    try {
        const result = await addSubmission(builtSubmission, FILE);

        if (!result.ok) {
            if (result.reason === 'invalid-submission' || result.reason === 'no-submission-with-id') {
                // error is client's fault
                console.error("Could not submit submission");
                await fs.rm(req.file.path, { force: true });
                res.status(400);
                return res.send("Could not submit");
            } else {
                // error is server's fault
                console.error("Could not submit submission");
                await fs.rm(req.file.path, { force: true });
                res.status(500);
                return res.send("Could not submit, somehting went wrong in the server");
            }
            
        }

        res.send("Successfully submitted!");
    } catch (error) {
        console.error("Could not submit submissions: ", error.message);
        await fs.rm(req.file.path, { force: true });
        res.status(500);
        return res.send("Could not submit");
    }
});

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
            res.status(400);
            return res.send("File size too large");
        } else {
            res.status(400);
            return res.send("Multer Error");
        }
    } else if (err.code === "INVALID_FILE_TYPE") {
        res.status(400);
        return res.send("Invalid file type");
    } else {
        res.status(500);
        return res.send("Unknown error");
    }

});

app.listen(3000, () => {
    console.log('listening on http://localhost:3000');
});

