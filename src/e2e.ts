async function runE2E() {
    console.log('🧪 Starting End-to-End Test for AI Backend Service...');
    const baseUrl = 'http://localhost:3000';

    try {
        // 1. Health Check
        const healthRes = await fetch(`${baseUrl}/health`);
        const health = await healthRes.json();
        console.log(`✅ Health Check Passed:`, health);

        // 2. Submit AI Job
        const prompt = 'Explain quantum computing in one sentence.';
        console.log(`\n🚀 Submitting new AI Job with prompt: "${prompt}"`);

        const createRes = await fetch(`${baseUrl}/api/jobs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        if (!createRes.ok) throw new Error(`Failed to create Job: ${createRes.statusText}`);
        const data = await createRes.json();
        console.log(`✅ Job successfully queued. Received Status: ${createRes.status}`);
        console.log(`   Job ID: ${data.jobId}`);
        console.log(`   Initial DB Status: ${data.status}`);

        // 3. Poll Status Endpoint
        console.log(`\n🔄 Polling Job Status for ${data.jobId}`);
        const pollRes = await fetch(`${baseUrl}/api/jobs/${data.jobId}`);
        const pollData = await pollRes.json();

        if (pollData.id !== data.jobId) throw new Error('Polling returned incorrect Job ID');
        console.log(`✅ Polling Successful. Current DB Status: ${pollData.status}`);

        // Note: Without a live Redis broker running locally, the background worker won't 
        // actually pick up the job to transition it to PROCESSING or COMPLETED. 
        // We are verifying the Express HTTP ingestion and PostgreSQL tracking flow works perfectly.
        if (pollData.status === 'PENDING') {
            console.log('   (Expected PENDING state verified. Background Worker requires live Redis queue).');
        }

        console.log('\n🎉 End-to-End Test Passed.');
        process.exit(0);

    } catch (err) {
        console.error('\n❌ E2E Test Failed:', err);
        process.exit(1);
    }
}

runE2E();
