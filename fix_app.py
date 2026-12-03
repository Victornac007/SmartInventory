import re

with open('src/App.tsx', 'r') as f:
    content = f.read()

content = content.replace("updateStoreSettings, ShieldAlert,", "updateStoreSettings,")
content = content.replace("const [showPrinterSettings, ShieldAlert, setShowPrinterSettings] = useState(false);", "const [showPrinterSettings, setShowPrinterSettings] = useState(false);")
content = content.replace("const [showSettings, ShieldAlert, setShowSettings] = useState(false);", "const [showSettings, setShowSettings] = useState(false);")


with open('src/App.tsx', 'w') as f:
    f.write(content)
