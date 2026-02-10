const express = require('express');
const path = require('path');
const app = express();
const PORT = 3001;


app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

let complaints = [];
let complaintCounter = 1;

function generateComplaintId() {
  const id = `CMP${String(complaintCounter).padStart(3, '0')}`;
  complaintCounter++;
  return id;
}

function formatDate() {
  const now = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ${now.getHours() >= 12 ? 'PM' : 'AM'}`;
}


app.get('/complaints', (req, res) => {
  res.json({
    success: true,
    count: complaints.length,
    data: complaints
  });
});

app.get('/complaints/:id', (req, res) => {
  const complaint = complaints.find(c => c.id === req.params.id);
  
  if (!complaint) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found'
    });
  }
  
  res.json({
    success: true,
    data: complaint
  });
});

app.post('/complaints', (req, res) => {
  const { name, email, subject, description } = req.body;
  
  if (!name || !email || !subject || !description) {
    return res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid email format'
    });
  }
  
  const newComplaint = {
    id: generateComplaintId(),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    subject: subject.trim(),
    description: description.trim(),
    status: 'pending',
    submittedAt: formatDate(),
    timestamp: new Date().toISOString()
  };
  
  complaints.push(newComplaint);
  
  res.status(201).json({
    success: true,
    message: 'Complaint submitted successfully',
    data: newComplaint
  });
});

app.put('/complaints/:id', (req, res) => {
  const { status } = req.body;
  const complaintIndex = complaints.findIndex(c => c.id === req.params.id);
  
  if (complaintIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found'
    });
  }
  
  const validStatuses = ['pending', 'resolved', 'rejected'];
  if (!status || !validStatuses.includes(status.toLowerCase())) {
    return res.status(400).json({
      success: false,
      message: 'Invalid status. Must be one of: pending, resolved, rejected'
    });
  }
  
  complaints[complaintIndex].status = status.toLowerCase();
  complaints[complaintIndex].updatedAt = formatDate();
  
  res.json({
    success: true,
    message: 'Complaint status updated successfully',
    data: complaints[complaintIndex]
  });
});

app.delete('/complaints/:id', (req, res) => {
  const complaintIndex = complaints.findIndex(c => c.id === req.params.id);
  
  if (complaintIndex === -1) {
    return res.status(404).json({
      success: false,
      message: 'Complaint not found'
    });
  }
  
  const deletedComplaint = complaints.splice(complaintIndex, 1)[0];
  
  res.json({
    success: true,
    message: 'Complaint deleted successfully',
    data: deletedComplaint
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
  console.log(`📝 User Portal: http://localhost:${PORT}`);
  console.log(`⚙️  Admin Panel: http://localhost:${PORT}/admin`);
});
