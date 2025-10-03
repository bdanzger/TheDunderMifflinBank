#!/usr/bin/env python3
"""
Dunder Mifflin Bank Application - Flask Backend
Handles form submissions and integrates with Alloy API
"""

from flask import Flask, request, jsonify, render_template, send_from_directory
from flask_cors import CORS
import requests
import base64
import json
import os
from datetime import datetime

app = Flask(__name__, static_folder='.', template_folder='.')
CORS(app)

# Import credentials from separate file
try:
    from credentials import ALLOY_USERNAME, ALLOY_PASSWORD
    print("✅ Credentials loaded successfully")
except ImportError:
    print("❌ Error: credentials.py not found or invalid")
    ALLOY_USERNAME = 'YOUR_USERNAME_HERE'
    ALLOY_PASSWORD = 'YOUR_PASSWORD_HERE'

# Configuration
ALLOY_CONFIG = {
    'BASE_URL': 'https://sandbox.alloy.co/v1',
    'USERNAME': ALLOY_USERNAME,
    'PASSWORD': ALLOY_PASSWORD,
}

def get_auth_header():
    """Generate Basic Auth header for Alloy API"""
    credentials = f"{ALLOY_CONFIG['USERNAME']}:{ALLOY_CONFIG['PASSWORD']}"
    encoded_credentials = base64.b64encode(credentials.encode()).decode()
    return f"Basic {encoded_credentials}"

def convert_date_format(date_str):
    """
    Convert date from MM/DD/YYYY to YYYY-MM-DD format
    Args:
        date_str: Date string in MM/DD/YYYY format
    Returns:
        Date string in YYYY-MM-DD format (ISO 8601)
    """
    try:
        # Parse MM/DD/YYYY format
        date_obj = datetime.strptime(date_str, '%m/%d/%Y')
        # Return in YYYY-MM-DD format
        return date_obj.strftime('%Y-%m-%d')
    except ValueError:
        # If parsing fails, return original string (validation will catch it)
        return date_str

@app.route('/')
def index():
    """Serve the main application page"""
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>')
def serve_static(filename):
    """Serve static files (CSS, JS, HTML)"""
    return send_from_directory('.', filename)

@app.route('/api/submit-application', methods=['POST'])
def submit_application():
    """
    Handle form submission and integrate with Alloy API
    """
    print("🚨 DEBUG: API endpoint called!")
    print(f"Request method: {request.method}")
    print(f"Request URL: {request.url}")
    print(f"Request path: {request.path}")
    try:
        # Get form data from request
        form_data = request.get_json()
        
        if not form_data:
            return jsonify({'error': 'No form data provided'}), 400
        
        # Map form data to Alloy API format
        # Convert date from MM/DD/YYYY to YYYY-MM-DD
        date_of_birth = form_data.get('dateOfBirth')
        if date_of_birth:
            date_of_birth = convert_date_format(date_of_birth)
        
        api_payload = {
            'name_first': form_data.get('firstName'),
            'name_last': form_data.get('lastName'),
            'email_address': form_data.get('email'),
            'phone_number': ''.join(filter(str.isdigit, form_data.get('phoneNumber', ''))),  # Remove formatting
            'address_line_1': form_data.get('addressLine1'),
            'address_city': form_data.get('city'),
            'address_state': form_data.get('state'),
            'address_postal_code': form_data.get('zipCode'),
            'address_country_code': 'US',
            'document_ssn': form_data.get('ssn'),
            'birth_date': date_of_birth
        }
        
        # Add optional fields if provided
        if form_data.get('addressLine2'):
            api_payload['address_line_2'] = form_data.get('addressLine2')
        
        # Remove None values
        api_payload = {k: v for k, v in api_payload.items() if v is not None}
        
        print(f"Sending to Alloy API: {json.dumps(api_payload, indent=2)}")
        
        # Make request to Alloy API
        response = requests.post(
            f"{ALLOY_CONFIG['BASE_URL']}/evaluations",
            headers={
                'Content-Type': 'application/json',
                'Authorization': get_auth_header()
            },
            json=api_payload,
            timeout=30
        )
        
        print(f"Alloy API Response Status: {response.status_code}")
        print(f"Alloy API Response: {response.text}")
        
        # Alloy may return 200 or 201 for a successful evaluation
        if response.status_code in (200, 201):
            api_response = response.json()
            print(f"Full API Response: {json.dumps(api_response, indent=2)}")
            
            outcome = api_response.get('summary', {}).get('outcome')
            print(f"Extracted outcome: '{outcome}' (type: {type(outcome)})")
            print(f"🚨 BACKEND DEBUG: Alloy API succeeded with outcome: '{outcome}'")
            
            # Map outcomes to our response format (case insensitive)
            if outcome and outcome.lower() == 'approved':
                return jsonify({
                    'status': 'approved',
                    'message': 'Success! Congratulations! Your application has been approved. Welcome to the Dunder Mifflin Bank family! You should receive your welcome packet and account information within 3-5 business days.'
                })
            elif outcome and outcome.lower() == 'manual review':
                return jsonify({
                    'status': 'manual_review',
                    'message': 'Thanks for submitting your application, we\'ll be in touch shortly! Your application is under manual review by our underwriting team. We will contact you within 2-3 business days with a final decision.'
                })
            elif outcome and outcome.lower() == 'denied':
                return jsonify({
                    'status': 'denied',
                    'message': 'Sorry, your application was not successful. This decision was based on our current lending criteria. You may reapply after 90 days.'
                })
            else:
                print(f"ERROR: Unrecognized outcome: '{outcome}'")
                return jsonify({
                    'status': 'error',
                    'message': f'Unexpected response from API: {outcome or "Unknown outcome"}'
                })
        
        else:
            # Handle API errors
            try:
                error_data = response.json()
                error_message = error_data.get('message', 'Unknown API error')
            except:
                error_message = f'HTTP {response.status_code} error'
            
            return jsonify({
                'status': 'error',
                'message': f'Application processing failed: {error_message}. Please try again later or contact support.'
            }), 500
    
    except requests.exceptions.Timeout:
        return jsonify({
            'status': 'error',
            'message': 'Request timed out. Please try again later.'
        }), 500
    
    except requests.exceptions.RequestException as e:
        print(f"Request error: {str(e)}")
        return jsonify({
            'status': 'error',
            'message': 'Network error occurred. Please check your connection and try again.'
        }), 500
    
    except Exception as e:
        print(f"Unexpected error: {str(e)}")
        return jsonify({
            'status': 'error',
            'message': 'An unexpected error occurred. Please try again later.'
        }), 500

@app.route('/health')
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'message': 'Dunder Mifflin Bank API is running'})

@app.errorhandler(404)
def not_found(error):
    """Log 404 errors to help debug"""
    print(f"🚨 404 ERROR: {request.method} {request.url} - Path: {request.path}")
    return jsonify({'error': 'Not found', 'path': request.path, 'method': request.method}), 404

if __name__ == '__main__':
    print("🏢 Starting Dunder Mifflin Bank Application...")
    print("📝 Make sure to update your Alloy credentials in app.py")
    print("🌐 Application will be available at: http://localhost:5000")
    
    # List all available routes
    print("📋 Available routes:")
    for rule in app.url_map.iter_rules():
        print(f"  {rule.methods} {rule.rule}")
    
    print("🚀 Starting server...")
    
    app.run(debug=True, host='0.0.0.0', port=5000)
