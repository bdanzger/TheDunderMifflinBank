// Dunder Mifflin Bank Application JavaScript

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('applicationForm');
    
    // US State codes for validation
    const validStates = [
        'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
        'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
        'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
        'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
        'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
    ];

    // Validation functions
    const validators = {
        firstName: (value) => {
            if (!value.trim()) return 'First name is required';
            if (value.trim().length < 2) return 'First name must be at least 2 characters';
            if (!/^[a-zA-Z\s'-]+$/.test(value)) return 'First name can only contain letters, spaces, hyphens, and apostrophes';
            return null;
        },

        lastName: (value) => {
            if (!value.trim()) return 'Last name is required';
            if (value.trim().length < 2) return 'Last name must be at least 2 characters';
            if (!/^[a-zA-Z\s'-]+$/.test(value)) return 'Last name can only contain letters, spaces, hyphens, and apostrophes';
            return null;
        },

        email: (value) => {
            if (!value.trim()) return 'Email address is required';
            // Must contain both @ symbol and a period
            if (!value.includes('@') || !value.includes('.')) return 'Please enter a valid email address';
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) return 'Please enter a valid email address';
            return null;
        },

        phoneNumber: (value) => {
            if (!value.trim()) return 'Phone number is required';
            // Remove all non-digit characters for validation
            const cleanPhone = value.replace(/\D/g, '');
            if (cleanPhone.length !== 10) return 'Phone number must be 10 digits';
            if (!/^\d{10}$/.test(cleanPhone)) return 'Please enter a valid phone number';
            return null;
        },

        dateOfBirth: (value) => {
            if (!value) return 'Date of birth is required';
            
            // Check if it matches MM/DD/YYYY format
            const dateRegex = /^\d{2}\/\d{2}\/\d{4}$/;
            if (!dateRegex.test(value)) return 'Date must be in MM/DD/YYYY format';
            
            // Parse MM/DD/YYYY format
            const parts = value.split('/');
            const month = parseInt(parts[0], 10);
            const day = parseInt(parts[1], 10);
            const year = parseInt(parts[2], 10);
            
            // Create date object (month is 0-indexed in JavaScript)
            const date = new Date(year, month - 1, day);
            const today = new Date();
            
            // Check if date is valid (checks for things like 13/45/2020)
            if (isNaN(date.getTime()) || 
                date.getMonth() !== month - 1 || 
                date.getDate() !== day || 
                date.getFullYear() !== year) {
                return 'Please enter a valid date';
            }
            
            // Check if date is not in the future
            if (date > today) return 'Date of birth cannot be in the future';
            
            // Check if person is at least 18 years old
            const age = today.getFullYear() - date.getFullYear();
            const monthDiff = today.getMonth() - date.getMonth();
            if (age < 18 || (age === 18 && monthDiff < 0) || 
                (age === 18 && monthDiff === 0 && today.getDate() < date.getDate())) {
                return 'You must be at least 18 years old to apply';
            }
            
            return null;
        },

        ssn: (value) => {
            if (!value.trim()) return 'Social Security Number is required';
            
            // Remove any non-digit characters for validation
            const cleanSSN = value.replace(/\D/g, '');
            
            if (cleanSSN.length !== 9) return 'SSN must be exactly 9 digits';
            if (!/^\d{9}$/.test(cleanSSN)) return 'SSN must contain only numbers';
            
            // Check for invalid SSN patterns
            if (cleanSSN === '000000000') return 'Invalid SSN format';
            if (cleanSSN.startsWith('000')) return 'Invalid SSN format';
            if (cleanSSN.substring(3, 5) === '00') return 'Invalid SSN format';
            if (cleanSSN.substring(5, 9) === '0000') return 'Invalid SSN format';
            
            return null;
        },

        addressLine1: (value) => {
            if (!value.trim()) return 'Address Line 1 is required';
            if (value.trim().length < 5) return 'Please enter a complete address';
            return null;
        },

        addressLine2: (value) => {
            // Optional field, no validation needed if empty
            return null;
        },

        city: (value) => {
            if (!value.trim()) return 'City is required';
            if (value.trim().length < 2) return 'Please enter a valid city name';
            if (!/^[a-zA-Z\s'-]+$/.test(value)) return 'City name can only contain letters, spaces, hyphens, and apostrophes';
            return null;
        },

        state: (value) => {
            if (!value.trim()) return 'State is required';
            const stateUpper = value.trim().toUpperCase();
            if (!validStates.includes(stateUpper)) return 'Please enter a valid two-letter state code (e.g., NY, CA)';
            return null;
        },

        zipCode: (value) => {
            if (!value.trim()) return 'ZIP code is required';
            const zipRegex = /^\d{5}(-\d{4})?$/;
            if (!zipRegex.test(value.trim())) return 'Please enter a valid ZIP code (12345 or 12345-6789)';
            return null;
        },

        country: (value) => {
            if (value !== 'US') return 'Country must be "US" for this application';
            return null;
        }
    };

    // Validation only on blur (clicking away/tab)
    Object.keys(validators).forEach(fieldName => {
        const field = document.getElementById(fieldName);
        const errorElement = document.getElementById(fieldName + 'Error');
        
        if (field && errorElement) {
            field.addEventListener('blur', function() {
                validateField(fieldName, field.value, errorElement);
            });

            field.addEventListener('input', function() {
                // Only clear existing errors, don't validate until blur
                if (errorElement.textContent && field.value.trim()) {
                    errorElement.textContent = '';
                }
                
                // Format SSN and State inputs
                if (fieldName === 'ssn') {
                    // Remove non-digits and limit to 9 characters
                    field.value = field.value.replace(/\D/g, '').substring(0, 9);
                }
                
                if (fieldName === 'state') {
                    // Convert to uppercase and limit to 2 characters
                    field.value = field.value.toUpperCase().substring(0, 2);
                }
            });
        }
    });

    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        
        let isValid = true;
        const formData = {};
        
        // Validate all fields
        Object.keys(validators).forEach(fieldName => {
            const field = document.getElementById(fieldName);
            const errorElement = document.getElementById(fieldName + 'Error');
            
            if (field && errorElement) {
                const error = validateField(fieldName, field.value, errorElement);
                if (error) {
                    isValid = false;
                } else {
                    formData[fieldName] = field.value.trim();
                }
            }
        });

        if (isValid) {
            submitApplication(formData);
        } else {
            // Scroll to first error
            const firstError = document.querySelector('.error-message:not(:empty)');
            if (firstError) {
                firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    });

    // Reset form
    form.addEventListener('reset', function() {
        // Clear all error messages
        document.querySelectorAll('.error-message').forEach(error => {
            error.textContent = '';
        });
        
        // No result message to hide since we redirect to results page
        
        // Reset country field to US
        document.getElementById('country').value = 'US';
    });

    function validateField(fieldName, value, errorElement) {
        const error = validators[fieldName](value);
        errorElement.textContent = error || '';
        return error;
    }

    function submitApplication(formData) {
        console.log('🚨 FRONTEND DEBUG: Submitting to Flask API', formData);
        // Submit directly to Flask backend API
        fetch('/api/submit-application', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        })
        .then(async response => {
            const text = await response.text();
            let data;
            try {
                data = text ? JSON.parse(text) : {};
            } catch (e) {
                console.error('🚨 FRONTEND DEBUG: Non-JSON response from backend:', text);
                data = { status: 'error', message: 'Unexpected server response. Please try again.' };
            }

            console.log('🚨 FRONTEND DEBUG: Backend HTTP status:', response.status);
            console.log('🚨 FRONTEND DEBUG: Backend JSON:', data);

            // Normalize message for URL
            const statusParam = data.status || 'error';
            const messageParam = data.message || 'Unknown server error.';

            // Redirect to results page with the response
            const params = new URLSearchParams();
            params.set('status', statusParam);
            params.set('message', messageParam);
            window.location.href = `results.html?${params.toString()}`;
        })
        .catch(error => {
            console.error('🚨 FRONTEND DEBUG: Fetch failed:', error);
            // Redirect to results page with error
            const params = new URLSearchParams();
            params.set('status', 'error');
            params.set('message', 'Network error occurred. Please try again later.');
            window.location.href = `results.html?${params.toString()}`;
        });
    }

    // showResult function removed - now redirecting to results.html

    // Initialize form
    document.getElementById('country').value = 'US';
});
