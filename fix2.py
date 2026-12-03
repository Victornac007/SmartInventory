import re

with open('src/components/PrinterSettings.tsx', 'r') as f:
    lines = f.readlines()

for i in range(len(lines)):
    if 'setMessage(\'Selecciona una impresora primero\'); setTimeout(() => setMessage(""), 5000)' in lines[i]:
        lines[i] = "    onClick={() => { if (printer.name) handleBasicTestPrint(printer.name); else { setMessage('Selecciona una impresora primero'); setTimeout(() => setMessage(''), 5000); } } }\n"

with open('src/components/PrinterSettings.tsx', 'w') as f:
    f.writelines(lines)
