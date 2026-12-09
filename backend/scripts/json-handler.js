// Practical 1.III: print "Hello world" on the server side
console.log("Hello world from the server side!");

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const filePath = path.join(__dirname, 'data.json');

// Practical 1.IV: create an "app.js" file to create and store JSON Object in the File
const createAndStoreJSON = () => {
    // Practical 2.I: Create a JSON object
    const userProfile = {
        title: "StreamSphere JSON Data",
        user: {
            id: 101,
            name: "John Doe",
            role: "Creator"
        },
        // Practical 2.III: Create and display multi-dimensional JSON Arrays
        categories: [
            { id: 1, name: "Gaming", active: true },
            { id: 2, name: "Music", active: true },
            { id: 3, name: "Education", active: false }
        ]
    };

    // Practical 2.I: display the same using node.js in the terminal
    console.log("\n--- Practical 2.I & 2.III: Display JSON Object & Multi-Dimensional Array ---");
    console.log(JSON.stringify(userProfile, null, 2));

    // Accessing individual elements of the multi-dimensional JSON Arrays (Practical 2.III)
    console.log("\n--- Accessing Individual Elements ---");
    console.log(`First Category Name: ${userProfile.categories[0].name}`);
    console.log(`Second Category Status Active: ${userProfile.categories[1].active}`);

    // Store in File
    fs.writeFileSync(filePath, JSON.stringify(userProfile, null, 2), 'utf-8');
    console.log(`\n--- Practical 1.IV: Data successfully stored in ${filePath} ---`);
};

// Practical 2.II: Create a Node.js script to read and display the content of the external JSON file.
const readExternalJSON = () => {
    try {
        const data = fs.readFileSync(filePath, 'utf-8');
        const parsedData = JSON.parse(data);
        console.log("\n--- Practical 2.II: Read External JSON File ---");
        console.log("Content from File:");
        console.log(parsedData);
    } catch (err) {
        console.error("Error reading file:", err);
    }
};

// Execute functions
createAndStoreJSON();
readExternalJSON();
