const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

// Mock AI Firewall Middleware
const aiFirewall = async (req, res, next) => {
    // Bypass firewall for Authentication routes
    if (req.originalUrl.startsWith('/api/auth')) {
        return next();
    }
    
    try {
        const response = await fetch('http://127.0.0.1:8000/analyze-anomaly', {
            method: 'POST',
            signal: AbortSignal.timeout(1000),
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: req.headers['x-user-id'] || 'anonymous',
                role: req.headers['x-user-role'] || 'student',
                endpoint: req.originalUrl,
                method: req.method,
                payload_size: req.body ? JSON.stringify(req.body).length : 0,
                timestamp: Date.now()
            })
        });
        
        if (response.ok) {
            const result = await response.json();
            if (result.is_anomalous) {
                console.warn(`[AI Firewall] Blocked anomalous request: ${JSON.stringify(result.reason)}`);
                return res.status(429).json({ error: 'Request blocked due to anomalous activity detected.', details: result.reason });
            }
        }
    } catch (error) {
        console.log(`[AI Firewall] AI service unreachable, falling back to pass-through. Error details: ${error.message}`);
    }
    next();
};

app.use(aiFirewall);

// Routes
const apiRoutes = require('./routes');
app.use('/api', apiRoutes);

app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'Nestara API Gateway' });
});

const { startCron } = require('./cron');

app.listen(port, () => {
    console.log(`Nestara API running on http://localhost:${port}`);
    startCron();
});
