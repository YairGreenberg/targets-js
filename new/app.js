const axios = require('axios');
const inquirer = require('inquirer');

async function menu() {
    const { action } = await inquirer.prompt([{
        type: 'list',
        name: 'action',
        message: 'Operations:',
        choices: ['Add Target', 'Add Weapon', 'Attack', 'View All', 'Exit']
    }]);

    if (action === 'Exit') process.exit();

    try {
        if (action === 'Attack') {
            const { tid, wid } = await inquirer.prompt([
                { name: 'tid', message: 'Target ID:' },
                { name: 'wid', message: 'Weapon ID:' }
            ]);
            const res = await axios.post(`http://localhost:3000/targets/${tid}/attack`, { weaponId: wid });
            console.log("Response:", res.data);
        }
        // ... הוספת שאר הפונקציות (GET/POST) בצורה דומה
    } catch (e) {
        console.log("Error:", e.response?.data?.error || e.message);
    }
    menu();
}
menu();