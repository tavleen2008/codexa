const App = () => {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#000000',
        color: '#ffffff',
        fontFamily: 'Inter, system-ui, sans-serif',
        padding: '2rem'
      }}
    >
      <section style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: '2.5rem', margin: 0 }}>Codexa</h1>
        <p style={{ marginTop: '0.75rem', fontSize: '1.125rem', color: '#d4d4d4' }}>
          Offline Coding Workspace
        </p>
        <p style={{ marginTop: '0.5rem', fontSize: '0.95rem', color: '#a3a3a3' }}>
          Version 0.1.0
        </p>
      </section>
    </main>
  );
};

export default App;
