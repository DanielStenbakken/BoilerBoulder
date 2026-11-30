const fs = require('fs/promises');

// function to check if character is either a letter or a number
const isAlphanumeric = (char) => /^[a-zA-Z0-9]$/.test(char);
const isWhitespace = (char) => /^\s$/.test(char);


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

// add a submission to the given file (which should be submissions.json). returns the submission if successful
async function addSubmission(submission, file) {
    let submissions = [];
    let builtSubmission;

    const issueList = await validateSubmission(submission);

    if (issueList.length > 0) {
        return {ok: false, reason: 'invalid-submission'};
    }

    try {
        submissions = await readSubmissions(file);
        if (submissions === null) {
            console.error("Error writing submission");
            return {ok : false, reason: 'writing-submission-error'};
        }

        const uploadDate = new Date().toISOString();

        builtSubmission = {
            "id": submission.id,
            "climberName": submission.climberName.trim(),
            "problemName": submission.problemName.trim(),
            "grade": submission.grade,
            // submissions are automatically approved for now, until admin panel is implemented later
            "status": "approved",
            "uploadDate": uploadDate,
            "fileName": submission.fileName
        };

        submissions.push(builtSubmission);
        let submissionsString = JSON.stringify(submissions, null, 2);
        await fs.writeFile(file, submissionsString);
    } catch (error) {
        console.error("Error writing submission: ", error.message);
        return {ok: false, reason: 'writing-submission-error'};
    }

    return {ok: true, builtSubmission};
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

/* note for TA: i wrote this getSubmissionsOfProblemName and implemented it 
 into feed.html as my extra search filter feature added after the MVP was complete and before 11:59 PM on November 29th. 
 I did not realize the extra feature was meant to be written within a seperate branch and then merged and I apologize.*/

// gets all submissions that have a given status and problemname. useful for a search bar on the feed page.

async function getSubmissionsOfProblemName(file, status, problemName) {
    let submissions = [];
    let problemNameArray = [];
    try {
        let editedProblemName = problemName;

        if (problemName === undefined) {
            editedProblemName = '';
        }

        if (typeof editedProblemName !== 'string') {
            console.error("problemName is not a string");
            return {ok: false, reason: 'problemName-is-not-a-string'};
        }

        const submissionsObject = await getSubmissionsOfStatus(file, status);
        submissions = submissionsObject.statusArray;

        if (submissions === undefined || submissions === null) {
            console.error("Error reading submissions");
            return { ok: false, reason: 'submissions-read-failed'};
        }

        for (const submission of submissions) {
            const currentProblemName = submission.problemName;
            if (currentProblemName.toLowerCase().startsWith(editedProblemName.toLowerCase())) {
                problemNameArray.push(submission);
            }
        }
    } catch (error) {
        console.error("Error getting problems starting with problem name: ", error.message);
        return {ok: false, reason: 'misc-error'};
    }

    return {ok: true, problemNameArray};
}

// check if there are any errors with the submission, if there are, return a list of the issues with the submission
async function validateSubmission(submission) {
    const keys = Object.keys(submission);

    // the submission should contain these keys, and no extras
    const allowed = ['climberName', 'problemName', 'grade', 'id', 'fileName'];

    let issueList = [];

    if (submission.climberName === null || submission.problemName === null || submission.grade === null || submission.id === null || submission.fileName === null) {
        console.error("One of the submission keys contains a null value");
        issueList.push("One of the submission keys contains a null value");
        return issueList;
    } 

    if (typeof submission.climberName !== 'string') {
        console.error("climberName must be a string");
        issueList.push("climberName must be a string");
        return issueList;
    }

    if (typeof submission.problemName !== 'string') {
        console.error("problemName must be a string");
        issueList.push("problemName must be a string");
        return issueList;
    }

    if (typeof submission.id !== 'string') {
        console.error("id must be a string");
        issueList.push("id must be a string");
        return issueList;
    }

    if (submission.id === undefined) {
        console.error("Submission id is undefined");
        issueList.push("Submission id is undefined");
        return issueList;
    }

    if (typeof submission.fileName !== 'string') {
        console.error("fileName must be a string");
        issueList.push("fileName must be a string");
        return issueList;
    }

    if (submission.fileName.trim().length === 0) {
        console.error("fileName is empty");
        issueList.push("fileName is empty");
        return issueList;
    }

    if (submission.fileName === undefined) {
        console.error("File name is undefined");
        issueList.push("File name is undefined");
        return issueList;
    }

    // check if there are extra keys or less than 4 keys which would guarantee some keys are missing
    if (keys.length !== allowed.length) {
        issueList.push("Submission has less than or more than 4 keys");
    } 

    // check if any keys are missing. Even if there are 4 keys, if one of them is invalid all 4 required keys cannot be present
    for (let i = 0; i < allowed.length; i++) {
        if (!(keys.includes(allowed[i]))) {
            issueList.push("Submission has invalid keys");
            break;
        }
    }

    // check that climberName and problemName do not contain soley whitespace
    // also check that climberName and problemName do not contain any characters besides letters and digits
    const trimClimberName = submission.climberName.trim();
    if (trimClimberName.length === 0) {
        issueList.push("climberName is blank");
    } else {
        for (let i = 0; i < trimClimberName.length; i++) {
            if (!(isAlphanumeric(trimClimberName[i]) || isWhitespace(trimClimberName[i]))) {
                issueList.push("climberName contains an invalid character");
                break;
            }
        }
    }

    const trimProblemName = submission.problemName.trim();
    if (trimProblemName.length === 0) {
        issueList.push("problemName is blank");
    } else {
        for (let i = 0; i < trimProblemName.length; i++) {
            if (!(isAlphanumeric(trimProblemName[i]) || isWhitespace(trimProblemName[i]))) {
                issueList.push("problemName contains an invalid character");
                break;
            }
        }
    }

    // first check that grade is a whole number, then check that the grade of the problem is not below 0, and not above 17
    const numGrade = submission.grade;
    if (!Number.isInteger(numGrade)) {
        issueList.push("grade must be a whole number");
    } else if (numGrade < 0 || numGrade > 17) {
        issueList.push("grade is below 0 or above 17");
    }
 
    for (let i = 0; i < issueList.length; i++) {
        console.error(issueList[i]);
    }

    return issueList;
}

module.exports = { readSubmissions, addSubmission, updateStatus, getSubmissionsOfStatus, validateSubmission, getSubmissionsOfProblemName };
