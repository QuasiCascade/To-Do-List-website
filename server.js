const express = require(''express'');
const cors = require(''cors'');
const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// In-memory store
let tasks = [];
let nextId = 1;

// Create
app.post('/tasks', (req, res) => {
  const { title, completed = false } = req.body;
  if (!title || typeof title !== 'string') {
    return res.status(400).json({ error: 'title is required' });
  }
  const task = { id: nextId++, title, completed: Boolean(completed) };
  tasks.push(task);
  res.status(201).json(task);
});

// Read all
app.get('/tasks', (req, res) => {
  res.json(tasks);
});

// Read one
app.get('/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.find(t => t.id === id);
  if (!task) return res.status(404).json({ error: 'not found' });
  res.json(task);
});

// Update
app.put('/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const task = tasks.find(t => t.id === id);
  if (!task) return res.status(404).json({ error: 'not found' });
  const { title, completed } = req.body;
  if (title !== undefined) {
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'title must be string' });
    }
    task.title = title;
  }
  if (completed !== undefined) {
    task.completed = Boolean(completed);
  }
  res.json(task);
});

// Delete
app.delete('/tasks/:id', (req, res) => {
  const id = Number(req.params.id);
  const index = tasks.findIndex(t => t.id === id);
  if (index === -1) return res.status(404).json({ error: 'not found' });
  const [removed] = tasks.splice(index, 1);
  res.json(removed);
});

app.listen(port, () => {
  console.log(Server is running on port );
});
