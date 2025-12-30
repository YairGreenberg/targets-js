import express from 'express';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();
const app = express();
app.use(express.json());

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// --- Weapons CRUD ---
app.get('/weapons', async (req, res) => {
    const { data, error } = await supabase.from('weapons').select('*');
    if (error) return res.status(500).json({ error: error.code, message: error.message });
    res.json(data);
});

app.post('/weapons', async (req, res) => {
    const { data, error } = await supabase.from('weapons').insert([req.body]).select();
    if (error) return res.status(400).json({ error: "INVALID_INPUT", message: error.message });
    res.status(201).json(data[0]);
});

// --- Targets CRUD ---
app.get('/targets', async (req, res) => {
    const { data, error } = await supabase.from('targets').select('*');
    res.json(data);
});

app.post('/targets', async (req, res) => {
    const { data, error } = await supabase.from('targets').insert([req.body]).select();
    if (error) return res.status(400).json({ error: "INVALID_INPUT", message: error.message });
    res.status(201).json(data[0]);
});

// --- Special Action: Attack ---
app.post('/targets/:id/attack', async (req, res) => {
    const targetId = req.params.id;
    const { weaponId } = req.body;

    // 1. בדיקה אם המטרה כבר הותקפה
    const { data: target } = await supabase.from('targets').select('*').eq('id', targetId).single();
    if (!target) return res.status(404).json({ error: "NOT_FOUND", message: "Target not found" });
    if (target.was_attacked) return res.status(409).json({ error: "ALREADY_ATTACKED", message: "Target already hit" });

    // 2. עדכון המטרה
    const { error: targetErr } = await supabase.from('targets')
        .update({ was_attacked: true, attacked_by_weapon_id: weaponId })
        .eq('id', targetId);

    // 3. עדכון מונה הנשק (Increment)
    const { data: weapon } = await supabase.from('weapons').select('targets_attacked_count').eq('id', weaponId).single();
    await supabase.from('weapons')
        .update({ targets_attacked_count: weapon.targets_attacked_count + 1 })
        .eq('id', weaponId);

    res.json({ message: "Attack successful", targetId, weaponId });
});

app.listen(process.env.PORT || 3000, () => console.log('Server running!'));