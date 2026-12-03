import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import React from "react";
import { Provider } from "react-redux";
import { GoogleOAuthProvider } from "@react-oauth/google";
import axios from "axios";   
import store from "./app/store.js";
import "./index.css";
import { BrowserRouter as Router } from "react-router-dom";
//const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// axios.interceptors.request.use((response) => {
//   console.log(response)
//   if (error.response && error.response.status === 401) {
//     console.log(error.response)
//     localStorage.removeItem("user");
//     window.location;
//   }
//   return Promise.reject(error);
// });
// console.log(
//   "Google Client ID:",
//   GOOGLE_CLIENT_ID
// );

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <Provider store={store}>
        <Router>
          <App />
        </Router>
      </Provider>
    </GoogleOAuthProvider>
  </StrictMode>,
);
