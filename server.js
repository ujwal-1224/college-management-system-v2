require('dotenv').config();
const express      = require('express');
const session      = require('express-session');
const bodyParser   = require('body-parser');
const cookieParser = require('cookie-parser');
const path         = require('path');

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
try { app.use(require('compression')()); } catch (_) {}
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
try { const { httpLogger } = require('./middleware/logger'); app.use(httpLogger); } catch (_) {}

app.use(session({
  secret: process.env.SESSION_SECRET || 'college-cms-secret-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: process.env.NODE_ENV === 'production', httpOnly: true, maxAge: 86400000 }
}));

app.get('/', (req, res) => {
  if (req.session && req.session.userId) return res.redirect('/' + req.session.role + '/dashboard');
  res.sendFile(require("path").join(__dirname, "views", "index.html"));
});

app.use('/',        require('./routes/auth'));
app.use('/student', require('./routes/student'));
app.use('/staff',   require('./routes/staff'));
app.use('/parent',  require('./routes/parent'));
app.use('/admin',   require('./routes/admin'));
try { app.use('/faculty', require('./routes/faculty')); } catch (_) {}

app.use((req, res) => {
  if (req.headers.accept && req.headers.accept.includes('application/json')) return res.status(404).json({ success: false, message: 'Not found' });
  res.redirect("/login");
});

app.use((err, req, res, _next) => {
  const status = err.statusCode || 500;
  const message = err.isOperational ? err.message : 'Something went wrong.';
  console.error('[ERROR]', err.message);
  if (req.headers.accept && req.headers.accept.includes('application/json')) return res.status(status).json({ success: false, message });
  res.status(status).send(message);
});

app.listen(PORT, () => {
  console.log('\n✓ College Management System');
  console.log('✓ Server running on http://localhost:' + PORT);
  console.log('✓ Login: http://localhost:' + PORT + '/login\n');
});

module.exports = app;
