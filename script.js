document.addEventListener('DOMContentLoaded', function() {
    const navbar = document.querySelector('.navbar');
    const hamburger = document.querySelector('.hamburger');
    const navMenu = document.querySelector('.nav-menu');
    const navLinks = document.querySelectorAll('.nav-link');
    const chatbotToggle = document.getElementById('chatbotToggle');
    const chatbotWindow = document.getElementById('chatbotWindow');
    const chatbotClose = document.getElementById('chatbotClose');
    const chatbotInput = document.getElementById('chatbotInput');
    const chatbotSend = document.getElementById('chatbotSend');
    const chatbotMessages = document.getElementById('chatbotMessages');

    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }

        revealOnScroll();
    });

    hamburger.addEventListener('click', () => {
        navMenu.classList.toggle('active');
        hamburger.classList.toggle('active');
    });

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                targetSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }

            navMenu.classList.remove('active');
            hamburger.classList.remove('active');
        });
    });

    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -100px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
            }
        });
    }, observerOptions);

    document.querySelectorAll('.scroll-reveal').forEach(el => {
        observer.observe(el);
    });

    function revealOnScroll() {
        const reveals = document.querySelectorAll('.product-card, .feature-item, .stat-item');
        
        reveals.forEach(element => {
            const elementTop = element.getBoundingClientRect().top;
            const elementVisible = 150;
            
            if (elementTop < window.innerHeight - elementVisible) {
                element.style.opacity = '1';
                element.style.transform = 'translateY(0)';
            }
        });
    }

    const statNumbers = document.querySelectorAll('.stat-number');
    let hasAnimated = false;

    function animateStats() {
        if (hasAnimated) return;

        const statsSection = document.querySelector('.stats');
        const statsSectionTop = statsSection.getBoundingClientRect().top;
        
        if (statsSectionTop < window.innerHeight - 100) {
            hasAnimated = true;
            
            statNumbers.forEach(stat => {
                const target = parseInt(stat.getAttribute('data-target'));
                const increment = target / 100;
                let current = 0;
                
                const updateCounter = () => {
                    if (current < target) {
                        current += increment;
                        stat.textContent = Math.ceil(current);
                        setTimeout(updateCounter, 20);
                    } else {
                        stat.textContent = target + (stat.parentElement.querySelector('.stat-label').textContent.includes('Rate') ? '%' : '+');
                    }
                };
                
                updateCounter();
            });
        }
    }

    window.addEventListener('scroll', animateStats);

    chatbotToggle.addEventListener('click', () => {
        chatbotWindow.classList.toggle('active');
    });

    chatbotClose.addEventListener('click', () => {
        chatbotWindow.classList.remove('active');
    });

    function addMessage(message, isUser = false) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
        
        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        
        const messageParagraph = document.createElement('p');
        messageParagraph.textContent = message;
        
        messageContent.appendChild(messageParagraph);
        messageDiv.appendChild(messageContent);
        chatbotMessages.appendChild(messageDiv);
        
        chatbotMessages.scrollTop = chatbotMessages.scrollHeight;
    }

    const conversationHistory = [];

    async function getBotResponseFromGroq(userMessage) {
        conversationHistory.push({
            role: 'user',
            content: userMessage
        });

        const systemPrompt = `You are a helpful AI assistant for TechHardware, a premium hardware components company. 
        
Company Information:
- We sell processors, memory solutions (DDR5 RAM up to 128GB), and storage drives (NVMe SSDs with PCIe 5.0)
- Contact: info@techhardware.com, support@techhardware.com, Phone: +1 (555) 123-4567
- Address: 123 Tech Street, Silicon Valley, CA
- We offer 24/7 support, fast worldwide shipping (3-5 days standard, express available)
- Free shipping on orders over $500
- Warranties: Lifetime on RAM, 3 years on CPUs, 5 years on SSDs
- We have 15,000+ happy customers in 50+ countries

Be friendly, helpful, and knowledgeable. Keep responses concise and professional. If asked about specific pricing or technical specs you don't know, suggest contacting the sales team.`;

        try {
            console.log('Sending request to /api/chat');
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: CONFIG.MODEL,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        ...conversationHistory
                    ],
                    temperature: 0.7,
                    max_tokens: 500
                })
            });

            console.log('Response status:', response.status);
            
            if (!response.ok) {
                const errorText = await response.text();
                console.error('API Error Response:', errorText);
                throw new Error(`API Error: ${response.status} - ${errorText}`);
            }

            const data = await response.json();
            console.log('API Response:', data);
            
            if (!data.choices || !data.choices[0] || !data.choices[0].message) {
                console.error('Invalid response format:', data);
                throw new Error('Invalid response format from API');
            }
            
            const botMessage = data.choices[0].message.content;
            
            conversationHistory.push({
                role: 'assistant',
                content: botMessage
            });

            if (conversationHistory.length > 10) {
                conversationHistory.splice(1, 2);
            }

            return botMessage;
        } catch (error) {
            console.error('Groq API Error:', error);
            return "I apologize, but I'm having trouble connecting right now. Please try again in a moment or contact our support team at support@techhardware.com for immediate assistance.";
        }
    }

    async function sendMessage() {
        const message = chatbotInput.value.trim();
        
        if (message === '') return;
        
        addMessage(message, true);
        chatbotInput.value = '';
        
        addMessage('...', false);
        const typingMessage = chatbotMessages.lastChild;
        
        try {
            const botResponse = await getBotResponseFromGroq(message);
            typingMessage.remove();
            addMessage(botResponse, false);
        } catch (error) {
            typingMessage.remove();
            addMessage("I apologize, but I'm having trouble connecting right now. Please try again in a moment.", false);
        }
    }

    chatbotSend.addEventListener('click', sendMessage);
    
    chatbotInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });

    const contactForm = document.querySelector('.contact-form');
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const formData = new FormData(contactForm);
        
        alert('Thank you for your message! We will get back to you soon.');
        contactForm.reset();
    });

    document.querySelectorAll('.product-card, .feature-item').forEach(card => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(30px)';
        card.style.transition = 'all 0.6s ease';
    });

    const heroButtons = document.querySelectorAll('.hero-buttons .btn');
    heroButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            if (button.classList.contains('btn-primary')) {
                document.querySelector('#products').scrollIntoView({
                    behavior: 'smooth'
                });
            } else {
                document.querySelector('#contact').scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    });

    const productButtons = document.querySelectorAll('.product-card .btn');
    productButtons.forEach(button => {
        button.addEventListener('click', () => {
            chatbotWindow.classList.add('active');
            setTimeout(() => {
                addMessage("I'm interested in learning more about this product. Can you provide more details?", true);
                setTimeout(() => {
                    addMessage("I'd be happy to help! Our sales team can provide detailed specifications and pricing. You can also email us at sales@techhardware.com or call +1 (555) 123-4567 for immediate assistance.", false);
                }, 600);
            }, 300);
        });
    });

    revealOnScroll();
});
