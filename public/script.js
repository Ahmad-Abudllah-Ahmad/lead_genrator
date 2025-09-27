// Function to parse real estate agent data
function parseRealEstateData(data) {
    const lines = data.split('\n');
    const agents = [];
    let currentAgent = {
        name: '',
        address: '',
        phone: '',
        email: '',
        website: '',
        problems: '',
        callScript: ''
    };
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        
        // Skip empty lines
        if (!line) continue;
        
        // Check if this line contains multiple fields (tab-separated)
        if (line.includes('\t')) {
            const fields = line.split('\t');
            // Process tab-separated data
            const processedAgent = processTabSeparatedFields(fields);
            if (processedAgent.name && isValidPhoneNumber(processedAgent.phone)) {
                // Add specific online problems and detailed call script
                const problemData = getSpecificOnlineProblems();
                processedAgent.problems = problemData.problems;
                processedAgent.callScript = generateDetailedCallScript(processedAgent, problemData.solutions);
                agents.push(processedAgent);
            }
            continue;
        }
        
        // Check if line is a name (starts with capital letter and contains words)
        if (isNameLine(line)) {
            // If we already have an agent being built with a name, save it only if phone is valid
            if (currentAgent.name && isValidPhoneNumber(currentAgent.phone)) {
                // Add specific online problems and detailed call script before saving
                const problemData = getSpecificOnlineProblems();
                currentAgent.problems = problemData.problems;
                currentAgent.callScript = generateDetailedCallScript(currentAgent, problemData.solutions);
                agents.push({...currentAgent});
            }
            // Reset for next agent
            currentAgent = {
                name: '',
                address: '',
                phone: '',
                email: '',
                website: '',
                problems: '',
                callScript: ''
            };
            currentAgent.name = line;
        } 
        // Check if line is an address
        else if (line.startsWith('Address:') || isAddressLine(line)) {
            const address = line.replace('Address:', '').trim();
            if (currentAgent.address) {
                currentAgent.address += ' ' + address;
            } else {
                currentAgent.address = address;
            }
        }
        // Check if line contains phone, email or website
        else {
            processContactInfoLine(line, currentAgent);
        }
    }
    
    // Don't forget the last agent, but only if phone is valid
    if (currentAgent.name && isValidPhoneNumber(currentAgent.phone)) {
        const problemData = getSpecificOnlineProblems();
        currentAgent.problems = problemData.problems;
        currentAgent.callScript = generateDetailedCallScript(currentAgent, problemData.solutions);
        agents.push({...currentAgent});
    }
    
    return agents;
}

// Function to check if a line is likely a name
function isNameLine(line) {
    // Names typically start with capital letters and contain multiple words
    // Exclude lines that are clearly not names
    const nonNameIndicators = ['address', 'p.o. box', 'po box', 'email', 'website', 'view profile', 'send enquiry', 'established', 'map'];
    const lowerLine = line.toLowerCase();
    
    // If it contains non-name indicators, it's not a name
    for (const indicator of nonNameIndicators) {
        if (lowerLine.includes(indicator)) {
            return false;
        }
    }
    
    // Names are typically 2 or more words with capital letters
    return /^[A-Z][a-zA-Z\s\(\)\-\&\,]+$/.test(line) && line.split(' ').length > 1;
}

// Function to check if a line is likely an address
function isAddressLine(line) {
    // Addresses often contain these keywords
    const addressKeywords = ['tower', 'building', 'street', 'floor', 'p.o. box', 'po box', 'safat', 'kuwait', 'area', 'complex'];
    const lowerLine = line.toLowerCase();
    
    for (const keyword of addressKeywords) {
        if (lowerLine.includes(keyword)) {
            return true;
        }
    }
    
    return false;
}

// Function to check if a phone number is valid
function isValidPhoneNumber(phone) {
    if (!phone || phone.trim() === '') {
        return false;
    }
    
    // Remove all spaces, dashes, and parentheses
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    
    // Check if it contains mostly digits (allowing for country codes)
    const digitCount = (cleanPhone.match(/\d/g) || []).length;
    
    // Valid phone numbers should have at least 7 digits
    return digitCount >= 7;
}

// Function to process contact info line with enhanced phone number extraction
function processContactInfoLine(line, agent) {
    // Enhanced phone number extraction with multiple patterns
    // Pattern 1: Standard international format with country code
    const internationalPattern = /(\+?965[\s\-]?\d{4}[\s\-]?\d{4})/g;
    
    // Pattern 2: Local Kuwait format (8 digits separated)
    const localPattern = /(2\d{3}[\s\-]?\d{4}|18\d{2}[\s\-]?\d{4}|[2-9]\d{6,7})/g;
    
    // Pattern 3: Complex formats with various separators
    const complexPattern = /([\d\-\s\/\(\)]{7,15})/g;
    
    // Try international pattern first
    let phones = line.match(internationalPattern);
    
    // If no international format found, try local pattern
    if (!phones || phones.length === 0) {
        phones = line.match(localPattern);
    }
    
    // If still no matches, try complex pattern
    if (!phones || phones.length === 0) {
        phones = line.match(complexPattern);
        // Filter out short matches that are likely not phone numbers
        if (phones) {
            phones = phones.filter(phone => {
                // Remove spaces and dashes to count actual digits
                const digitsOnly = phone.replace(/[\s\-\(\)\/]/g, '');
                return digitsOnly.length >= 7 && digitsOnly.length <= 15;
            });
        }
    }
    
    if (phones && phones.length > 0) {
        // Take the best phone number (most digits, most complete format)
        let bestPhone = phones[0];
        for (let i = 1; i < phones.length; i++) {
            const currentDigits = phones[i].replace(/[\s\-\(\)\/]/g, '');
            const bestDigits = bestPhone.replace(/[\s\-\(\)\/]/g, '');
            
            // Prefer longer numbers (more complete)
            if (currentDigits.length > bestDigits.length) {
                bestPhone = phones[i];
            }
            // Prefer numbers with country code
            else if (!bestPhone.includes('+965') && phones[i].includes('+965')) {
                bestPhone = phones[i];
            }
            // Prefer numbers with standard formatting
            else if (bestPhone.split('-').length < phones[i].split('-').length) {
                bestPhone = phones[i];
            }
        }
        
        // Format the phone number properly
        agent.phone = formatPhoneNumber(bestPhone.trim());
    }
    
    // Check for email
    if (line.toLowerCase().includes('email') || line.toLowerCase().includes('e-mail')) {
        agent.email = 'Yes'; // Mark that email is available
    }
    
    // Check for website
    if (line.toLowerCase().includes('website')) {
        agent.website = 'Yes'; // Mark that website is available
    }
    
    // Check for established year
    const establishedRegex = /(\d{4})\s*established/i;
    const establishedMatch = line.match(establishedRegex);
    if (establishedMatch) {
        // Just note that establishment year is available
    }
}

// Function to format phone numbers properly
function formatPhoneNumber(phone) {
    // Remove all spaces, dashes, and parentheses
    let cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
    
    // If it starts with 965 but no +, add the +
    if (cleanPhone.startsWith('965') && !cleanPhone.startsWith('+965')) {
        cleanPhone = '+' + cleanPhone;
    }
    
    // If it's a local Kuwait number (8 digits starting with 2, 18, etc.)
    if (/^(2\d{7}|18\d{6}|[2-9]\d{6})$/.test(cleanPhone)) {
        return '+965 ' + cleanPhone.replace(/(\d{4})(\d{4})/, '$1-$2');
    }
    
    // If it's already in international format
    if (cleanPhone.startsWith('+965')) {
        const numberPart = cleanPhone.substring(4);
        if (numberPart.length === 8) {
            return cleanPhone.substring(0, 4) + ' ' + numberPart.replace(/(\d{4})(\d{4})/, '$1-$2');
        }
    }
    
    // If we can't format it properly, return as is but clean
    return cleanPhone;
}

// Function to process tab-separated fields
function processTabSeparatedFields(fields) {
    const agent = {
        name: '',
        address: '',
        phone: '',
        email: '',
        website: '',
        problems: '',
        callScript: ''
    };
    
    // Map fields based on typical order: Name, Address, Phone, Email, Website
    if (fields[0]) agent.name = fields[0].trim();
    if (fields[1]) agent.address = fields[1].trim();
    
    // Process the remaining fields for contact info
    for (let i = 2; i < fields.length; i++) {
        const field = fields[i].trim().toLowerCase();
        if (field.includes('email')) {
            agent.email = 'Yes';
        } else if (field.includes('website')) {
            agent.website = 'Yes';
        } else if (/[0-9]/.test(field)) {
            // Likely a phone number - use enhanced extraction
            const tempAgent = { phone: '' };
            processContactInfoLine(fields[i].trim(), tempAgent);
            if (tempAgent.phone) {
                agent.phone = tempAgent.phone;
            }
        }
    }
    
    return agent;
}

// Function to get specific online problems faced by real estate agents
function getSpecificOnlineProblems() {
    const problemsAndSolutions = [
        {
            problems: "Low online visibility and poor search rankings",
            solutions: "Our digital marketing service boosts your online presence through SEO optimization, targeted Google Ads campaigns, and professional website design that attracts more qualified leads directly to you."
        },
        {
            problems: "Ineffective social media marketing and content creation",
            solutions: "We provide a complete social media management solution including professional content creation, targeted advertising, and engagement strategies that showcase your listings to potential buyers in Kuwait."
        },
        {
            problems: "Difficulty generating qualified leads from online channels",
            solutions: "Our lead generation system uses data-driven approaches to identify and attract potential buyers who are actively searching for properties like yours, delivering ready-to-convert leads directly to your inbox."
        },
        {
            problems: "Outdated website with poor user experience",
            solutions: "We design and develop modern, mobile-responsive websites with virtual tour integration and listing management systems that convert visitors into clients 3x more effectively."
        },
        {
            problems: "Lack of professional online branding and marketing materials",
            solutions: "Our branding package includes professional photography, virtual staging, marketing collateral, and consistent brand messaging across all digital platforms to position you as Kuwait's top real estate expert."
        }
    ];
    
    // Return a random problem/solution pair
    const randomIndex = Math.floor(Math.random() * problemsAndSolutions.length);
    return problemsAndSolutions[randomIndex];
}

// Function to generate detailed call script with complete solution
function generateDetailedCallScript(agent, solution) {
    const location = agent.address ? agent.address.split(',').pop().trim() : 'your area';
    const name = agent.name || 'Agent';
    
    return `1. Introduction: "Hello ${name}, this is [Your Name] from [Your Company]. I noticed you're a top real estate agent in ${location}."

2. Problem Identification: "Many successful agents in Kuwait are facing challenges with [problem from table] - is this something you've experienced?"

3. Solution Presentation: "${solution}"

4. Value Proposition: "Our clients typically see a 40% increase in qualified leads within the first 90 days, and we guarantee results or your investment back."

5. Social Proof: "We've helped agents like Al Raya Real Estate and Kuwait Commercial Markets Complex increase their client base significantly."

6. Engagement: "Would you be interested in a no-obligation consultation where we can analyze your current online presence and show you exactly how we can help you attract more buyers in ${location}?"`;
}

// Function to create table from agents data with problems and call script columns
function createAgentsTable(agents) {
    if (!agents || agents.length === 0) {
        return '<p>No real estate agents data found with valid phone numbers.</p>';
    }
    
    let tableHTML = `
        <div class="table-controls">
            <button id="copyBtn" class="copy-button">Copy Table to Clipboard</button>
        </div>
        <table>
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Address</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Website</th>
                    <th>Common Problems</th>
                    <th>Call Script</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    agents.forEach(agent => {
        tableHTML += `
            <tr>
                <td>${agent.name || ''}</td>
                <td>${agent.address || ''}</td>
                <td>${agent.phone || ''}</td>
                <td>${agent.email || ''}</td>
                <td>${agent.website || ''}</td>
                <td>${agent.problems || ''}</td>
                <td>${agent.callScript || ''}</td>
            </tr>
        `;
    });
    
    tableHTML += `
            </tbody>
        </table>
    `;
    
    return tableHTML;
}

// Function to simulate web search for additional agent information
async function searchAgentInfo(agentName) {
    // In a real implementation, this would call a web search API
    // For now, we'll return simulated data
    return new Promise((resolve) => {
        setTimeout(() => {
            const info = {
                reputation: "Good reputation in Kuwait real estate market",
                specialties: "Residential and commercial properties",
                yearsExperience: "10+ years in the industry",
                recentSales: "50+ properties sold last year"
            };
            resolve(info);
        }, 1000); // Simulate network delay
    });
}

// Function to process the data when button is clicked
document.getElementById('generateBtn').addEventListener('click', async function() {
    const inputData = document.getElementById('businessInput').value;
    const agents = parseRealEstateData(inputData);
    
    // Simulate web search for additional information (in a real app, this would be actual web search)
    for (let i = 0; i < Math.min(agents.length, 3); i++) {
        const additionalInfo = await searchAgentInfo(agents[i].name);
        // Enhance the call script with additional information
        if (agents[i].callScript) {
            agents[i].callScript += ` Additional Info: ${additionalInfo.reputation}.`;
        }
    }
    
    const tableHTML = createAgentsTable(agents);
    document.getElementById('outputTable').innerHTML = tableHTML;
    
    // Add event listener to the copy button (now part of the table HTML)
    if (agents.length > 0) {
        document.getElementById('copyBtn').addEventListener('click', function() {
            const table = document.querySelector('table');
            const range = document.createRange();
            range.selectNode(table);
            window.getSelection().removeAllRanges();
            window.getSelection().addRange(range);
            document.execCommand('copy');
            window.getSelection().removeAllRanges();
            
            // Show feedback
            const originalText = this.textContent;
            this.textContent = 'Copied!';
            setTimeout(() => {
                this.textContent = originalText;
            }, 2000);
        });
    }
});

// Copy to clipboard functionality (for cases where the button is added separately)
function setupCopyButton() {
    const copyBtn = document.getElementById('copyBtn');
    if (copyBtn) {
        copyBtn.addEventListener('click', function() {
            const table = document.querySelector('table');
            if (table) {
                const range = document.createRange();
                range.selectNode(table);
                window.getSelection().removeAllRanges();
                window.getSelection().addRange(range);
                document.execCommand('copy');
                window.getSelection().removeAllRanges();
                
                // Show feedback
                const originalText = this.textContent;
                this.textContent = 'Copied!';
                setTimeout(() => {
                    this.textContent = originalText;
                }, 2000);
            }
        });
    }
}