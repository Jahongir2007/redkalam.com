import ReactDOM from "react-dom/client";
// import React from 'react'
import './index.css'
import App from './App.jsx'
import { installAdminSessionGuard } from './config/adminroles.js'
import { installUserBanGuard } from './config/userban.js'

installAdminSessionGuard()
installUserBanGuard()

ReactDOM.createRoot(document.getElementById('root')).render(
    // <React.StrictMode>
        <App />
    // </React.StrictMode>
)