import axios from 'axios';
import readline from 'readline-sync';

const BASE_URL = 'http://localhost:3000';

async function mainMenu() {
    while (true) {
        console.log(`
        --- CONTROL CONSOLE ---
        1. List Weapons
        2. Create Weapon
        3. List Targets
        4. Create Target
        5. ATTACK A TARGET
        0. Exit
        `);
        
        const choice = readline.question("Choose option: ");

        try {
            if (choice === '1') {
                const res = await axios.get(`${BASE_URL}/weapons`);
                console.table(res.data);
            } else if (choice === '5') {
                const targetId = readline.question("Target ID: ");
                const weaponId = readline.question("Weapon ID: ");
                const res = await axios.post(`${BASE_URL}/targets/${targetId}/attack`, { weaponId });
                console.log("BOOM! 🚀", res.data);
            } else if (choice === '0') break;
        } catch (err) {
            console.error("Error:", err.response?.data?.message || err.message);
        }
    }
}

mainMenu();