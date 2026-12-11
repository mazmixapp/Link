import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// This file serves as the entry point for the React application.
// It assumes there is an element with id="root" in your index.html file.

const container = document.getElementById('root');

if (container) {
  (window as unknown as { __APP_MOUNTED__?: boolean }).__APP_MOUNTED__ = true;
  const root = ReactDOM.createRoot(container);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} else {
  console.error('Fatal: Could not find root element to mount the React application.');
}

// Register the service worker for offline capabilities.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(registration => {
      console.log('ServiceWorker registration successful with scope: ', registration.scope);
    }, err => {
      console.log('ServiceWorker registration failed: ', err);
    });
  });
}
