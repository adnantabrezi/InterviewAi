"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
require("express-async-errors");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const auth_routes_1 = __importDefault(require("./modules/auth/auth.routes"));
const categories_routes_1 = __importDefault(require("./modules/categories/categories.routes"));
const interviews_routes_1 = __importDefault(require("./modules/interviews/interviews.routes"));
const analytics_routes_1 = __importDefault(require("./modules/analytics/analytics.routes"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.use((0, cors_1.default)());
app.use(express_1.default.json());
app.use('/api/auth', auth_routes_1.default);
app.use('/api/categories', categories_routes_1.default);
app.use('/api/interviews', interviews_routes_1.default);
app.use('/api/analytics', analytics_routes_1.default);
app.use((err, _req, res, _next) => {
    if (err.name === 'ZodError') {
        return res.status(400).json({ error: 'Validation error', details: err.errors });
    }
    if (err.code === 'P2003' || err.code === 'P2025') {
        return res.status(404).json({ error: 'Resource not found' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
});
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
//# sourceMappingURL=app.js.map