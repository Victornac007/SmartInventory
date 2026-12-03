const fs = require('fs');
let code = fs.readFileSync('src/components/PrinterSettings.tsx', 'utf8');

// add message state
code = code.replace(
  "const [showPosGuide, setShowPosGuide] = useState(true);",
  "const [showPosGuide, setShowPosGuide] = useState(true);\n  const [message, setMessage] = useState('');"
);

// add message display
code = code.replace(
  "{mainContent}",
  "{message && <div className=\"mb-4 p-3 rounded-xl text-center font-bold bg-brand-gold text-brand-blue-dark\">{message}</div>}\n          {mainContent}"
);

// replace alerts
code = code.replace(/alert\((.*?)\)/g, 'setMessage($1); setTimeout(() => setMessage(""), 5000)');

fs.writeFileSync('src/components/PrinterSettings.tsx', code);
