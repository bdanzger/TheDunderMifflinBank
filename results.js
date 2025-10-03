// Results page JavaScript

document.addEventListener('DOMContentLoaded', function() {
    const resultsContainer = document.getElementById('applicationResults');
    
    // Get application data from URL parameters (sent by Flask backend)
    const urlParams = new URLSearchParams(window.location.search);
    const status = urlParams.get('status');
    const message = urlParams.get('message');
    
    console.log('🚨 RESULTS DEBUG: URL Params - Status:', status, 'Message:', message);
    
    if (status && message) {
        // Display results from URL parameters (from Flask backend)
        displayResults(status, message);
    } else {
        // No data available, redirect back to form
        displayError();
    }
});

function processApplication(applicationData) {
    // Map form data to Alloy API format
    const apiPayload = {
        name_first: applicationData.firstName,
        name_last: applicationData.lastName,
        email_address: applicationData.email,
        phone_number: applicationData.phoneNumber.replace(/\D/g, ''), // Remove formatting
        address_line_1: applicationData.addressLine1,
        address_line_2: applicationData.addressLine2 || undefined, // Only include if provided
        address_city: applicationData.city,
        address_state: applicationData.state,
        address_postal_code: applicationData.zipCode,
        address_country_code: 'US',
        document_ssn: applicationData.ssn,
        birth_date: applicationData.dateOfBirth
    };

    // Remove undefined fields
    Object.keys(apiPayload).forEach(key => {
        if (apiPayload[key] === undefined) {
            delete apiPayload[key];
        }
    });

    console.log('Sending to Alloy API:', apiPayload);

    // Make API call to Alloy
    fetch(API_CONFIG.getApiUrl(), {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': API_CONFIG.getAuthHeader()
        },
        body: JSON.stringify(apiPayload)
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(errorData => {
                throw new Error(`API Error ${response.status}: ${errorData.message || 'Unknown error'}`);
            });
        }
        return response.json();
    })
    .then(data => {
        console.log('Alloy API Response:', data);
        
        // Extract outcome from response
        const outcome = data.summary?.outcome;
        let status, message;
        
        switch (outcome) {
            case 'Approved':
                status = 'approved';
                message = 'Success! Congratulations! Your application has been approved. Welcome to the Dunder Mifflin Bank family! You should receive your welcome packet and account information within 3-5 business days.';
                break;
            case 'Manual Review':
                status = 'manual_review';
                message = 'Thanks for submitting your application, we\'ll be in touch shortly! Your application is under manual review by our underwriting team. We will contact you within 2-3 business days with a final decision.';
                break;
            case 'Deny':
                status = 'denied';
                message = 'Sorry, your application was not successful. This decision was based on our current lending criteria. You may reapply after 90 days.';
                break;
            default:
                status = 'error';
                message = `Unexpected response from API: ${outcome || 'Unknown outcome'}`;
        }
        
        displayResults(status, message);
        
        // Clear stored data
        localStorage.removeItem('applicationData');
    })
    .catch(error => {
        console.error('API Error:', error);
        displayResults('error', `Application processing failed: ${error.message}. Please try again later or contact support.`);
        
        // Clear stored data
        localStorage.removeItem('applicationData');
    });
}

function displayResults(status, message) {
    const resultsContainer = document.getElementById('applicationResults');
    
    // Friendly summaries for common error cases
    if (status === 'error') {
        let friendly = 'Something went wrong. Please try again.';
        if (message && /timeout/i.test(message)) {
            friendly = 'The request timed out. Please try again in a moment.';
        } else if (message && /auth|unauthorized|credentials/i.test(message)) {
            friendly = 'Authentication failed. Please verify API credentials on the server.';
        } else if (message && /network|fetch/i.test(message)) {
            friendly = 'Network error. Check your internet connection and retry.';
        }
        message = `${friendly}\n\nDetails: ${message || 'No additional information.'}`;
    }

    let statusClass = '';
    let statusTitle = '';
    let statusIcon = '';
    
    switch (status) {
        case 'approved':
            statusClass = 'success';
            statusTitle = 'Application Approved! 🎉';
            statusIcon = '✅';
            break;
        case 'denied':
            statusClass = 'error';
            statusTitle = 'Application Denied';
            statusIcon = '❌';
            break;
        case 'manual_review':
            statusClass = 'pending';
            statusTitle = 'Under Review';
            statusIcon = '⏳';
            break;
        default:
            statusClass = 'error';
            statusTitle = 'Unknown Status';
            statusIcon = '❓';
    }
    
    resultsContainer.innerHTML = `
        <div class="result-card ${statusClass}">
            <div class="result-icon">${statusIcon}</div>
            <h3 class="result-title">${statusTitle}</h3>
            <div class="result-message">
                <p>${message}</p>
            </div>
            ${status === 'approved' ? `
                <div class="next-steps">
                    <h4>Next Steps:</h4>
                    <ul>
                        <li>Check your email for account setup instructions</li>
                        <li>Download our mobile banking app</li>
                        <li>Visit any Dunder Mifflin Bank branch with a valid ID</li>
                    </ul>
                </div>
            ` : ''}
            ${status === 'manual_review' ? `
                <div class="next-steps">
                    <h4>What to Expect:</h4>
                    <ul>
                        <li>We may contact you for additional information</li>
                        <li>Check your email regularly for updates</li>
                        <li>No action is required from you at this time</li>
                    </ul>
                </div>
            ` : ''}
        </div>
    `;
}

function displayError() {
    const resultsContainer = document.getElementById('applicationResults');
    resultsContainer.innerHTML = `
        <div class="result-card error">
            <div class="result-icon">❌</div>
            <h3 class="result-title">Error</h3>
            <div class="result-message">
                <p>No application data found. Please return to the application form and submit your information.</p>
            </div>
        </div>
    `;
}

function goBack() {
    window.location.href = 'index.html';
}
