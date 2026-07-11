import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
const App = () => {
    return (_jsx("main", { style: {
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#000000',
            color: '#ffffff',
            fontFamily: 'Inter, system-ui, sans-serif',
            padding: '2rem'
        }, children: _jsxs("section", { style: { textAlign: 'center' }, children: [_jsx("h1", { style: { fontSize: '2.5rem', margin: 0 }, children: "Codexa" }), _jsx("p", { style: { marginTop: '0.75rem', fontSize: '1.125rem', color: '#d4d4d4' }, children: "Offline Coding Workspace" }), _jsx("p", { style: { marginTop: '0.5rem', fontSize: '0.95rem', color: '#a3a3a3' }, children: "Version 0.1.0" })] }) }));
};
export default App;
