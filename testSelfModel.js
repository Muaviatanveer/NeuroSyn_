import selfModel from './backend/src/services/selfModel.js'; // adjust path if needed

async function test() {
    console.log('--- Testing SelfModel Queries ---');

    // Query capabilities
    const capabilities = await selfModel.query('list forgeable substrates');
    console.log('Capabilities:', capabilities);

    // Query performance/health
    const health = await selfModel.query('system health');
    console.log('Health:', health);

    // Query architecture
    const architecture = await selfModel.query('system architecture');
    console.log('Architecture:', architecture);

    // Update a belief
    await selfModel.updateSelfBelief('testBelief', { value: 42 });
    console.log('Updated self-belief.');

    // Log a system action
    await selfModel.logSystemAction('TEST_ACTION', { foo: 'bar' });
    console.log('System action logged.');
}

test();
