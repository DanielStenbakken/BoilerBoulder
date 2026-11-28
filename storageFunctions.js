const fs = require('fs/promises');

/* this file contains functions that will be used by other parts of the app.
these functions will primarily be used to store video submissions within data/submissions,
or retrieve existing video submissions from there.
*/

// reads the given file (which should be submissions.json) and returns it as an array
async function readSubmissions(file) {
    let submissionData = [];

    try {
        const rawData = await fs.readFile(file, 'utf8');
        submissionData = JSON.parse(rawData);
    } catch (error) {
        // if file is missing, make it
        if (error.code === "ENOENT") {
            try {
                await fs.mkdir('data', {recursive: true});
                await fs.writeFile(file, "[]");
            } catch (writeError) {
                console.error("Error writing ", file);
                return null;
            }
            
        } else {
            console.error("Error reading file: ", error.message);
            return null;
        }
    }

    // if the file is missing, an empty array will be returned
    return submissionData;
}

// add a submission to the given file (which should be submissions.json). returns the submission if successful, null otherwise
async function addSubmission(submission, file) {
    let submissions = [];

    try {
        submissions = await readSubmissions(file);
        if (submissions === null) {
            console.error("Error writing submission");
            return null;
        }
        submissions.push(submission);
        let submissionsString = JSON.stringify(submissions, null, 2);
        await fs.writeFile(file, submissionsString);
    } catch (error) {
        console.error("Error writing submission: ", error.message);
        return null;
    }

    return submission;
}

// find a certain problem video submission by id, and change status. return status if successful, null otherwise
async function updateStatus(id, file, status) {
    let submissions = [];
    try {
        submissions = await readSubmissions(file);
        if (submissions === null) {
            console.error("Error updating submission status");
            return { ok: false, reason: 'submissions-read-failed'};
        }

        if (!(status === "approved" || status === "rejected")) {
            console.error(status, " is not a valid status");
            return { ok: false, reason: 'invalid-status'};
        }

        const submission = submissions.find((s) => s.id === id);

        if (!submission) {
            console.error("Could not find submission with the id: ", id);
            return { ok: false, reason: 'no-submission-with-id'};
        }
        
        submission.status = status;
        let submissionsString = JSON.stringify(submissions, null, 2);
        await fs.writeFile(file, submissionsString);
        
        return { ok: true, submission };
    } catch (error) {
        console.error("Error updating submission status: ", error.message);
        return { ok: false, reason: 'misc-error'};
    }
}

/* returns all submissions of the given status. useful for displaying all 
accepted videos to normal viewers, and providing a way for admins to see all pending videos */
async function getSubmissionsOfStatus(file, status) {
    let submissions = [];
    let statusArray = [];
    try {
        submissions = await readSubmissions(file);
        if (submissions === null) {
            console.error("Error updating submission status");
            return { ok: false, reason: 'submissions-read-failed'};
        }

        if (!(status === "approved" || status === "rejected" || status === "pendingApproval")) {
            console.error(status, " is not a valid status");
            return { ok: false, reason: 'invalid-status'};
        }

        statusArray = submissions.filter((p) => p.status === status);

        if (statusArray.length === 0) {
            console.log("There are zero submissions with the status: ", status);
        }

    } catch (error) {
        console.error("Erorr getting submissions of status: ", status, " ", error.message);
        return { ok: false, reason: 'misc-error'};
    }

    return { ok: true, statusArray };
}

module.exports = { readSubmissions, addSubmission, updateStatus, getSubmissionsOfStatus};