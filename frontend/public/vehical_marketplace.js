// Vehicle Marketplace Application
class VehicleMarketplace {
    constructor() {
        this.vehicles = [];
        this.filteredVehicles = [];
        this.currentFilters = {};
        this.init();
    }

    init() {
        this.loadVehicles();
        this.setupEventListeners();
        this.setupMobileMenu();
        this.checkUserSession();
        feather.replace();
    }

    async checkUserSession() {
        try {
            const response = await fetch('/api/auth-status');
            const result = await response.json();
            
            if (result.authenticated) {
                this.currentUser = result.user;
                console.log('User logged in:', this.currentUser);
            } else {
                console.log('User not logged in');
            }
        } catch (error) {
            console.error('Error checking auth status:', error);
        }
    }

    setupMobileMenu() {
        const mobileMenuButton = document.getElementById('mobile-menu-button');
        const mobileMenu = document.getElementById('mobile-menu');
        
        if (mobileMenuButton && mobileMenu) {
            mobileMenuButton.addEventListener('click', () => {
                mobileMenu.classList.toggle('active');
            });
        }
    }

    // Load data from your actual API
    async loadVehicles() {
        try {
            const response = await fetch('/api/vehicle-listings');
            const result = await response.json();
            
            if (result.success) {
                this.vehicles = result.data;
                this.filteredVehicles = [...this.vehicles];
                this.renderVehicles();
            } else {
                console.error('API Error:', result.message);
                this.showError('Failed to load vehicles from server.');
            }
        } catch (error) {
            console.error('Error loading vehicles:', error);
            this.showError('Failed to load vehicles. Please try again.');
        }
    }

    setupEventListeners() {
        // Filter inputs
        const makeFilter = document.getElementById('makeFilter');
        const minPrice = document.getElementById('minPrice');
        const maxPrice = document.getElementById('maxPrice');
        const fuelType = document.getElementById('fuelType');
        const sortBy = document.getElementById('sortBy');

        if (makeFilter) makeFilter.addEventListener('input', this.debounce(() => this.applyFilters(), 300));
        if (minPrice) minPrice.addEventListener('input', this.debounce(() => this.applyFilters(), 300));
        if (maxPrice) maxPrice.addEventListener('input', this.debounce(() => this.applyFilters(), 300));
        if (fuelType) fuelType.addEventListener('change', () => this.applyFilters());
        if (sortBy) sortBy.addEventListener('change', () => this.applyFilters());
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    applyFilters() {
        const makeFilter = document.getElementById('makeFilter')?.value.toLowerCase() || '';
        const minPrice = document.getElementById('minPrice')?.value || '';
        const maxPrice = document.getElementById('maxPrice')?.value || '';
        const fuelType = document.getElementById('fuelType')?.value || '';
        const sortBy = document.getElementById('sortBy')?.value || 'newest';

        this.filteredVehicles = this.vehicles.filter(vehicle => {
            const matchesMake = !makeFilter || 
                vehicle.make.toLowerCase().includes(makeFilter) ||
                vehicle.model.toLowerCase().includes(makeFilter);
            
            const matchesMinPrice = !minPrice || vehicle.expectedPrice >= parseInt(minPrice);
            const matchesMaxPrice = !maxPrice || vehicle.expectedPrice <= parseInt(maxPrice);
            const matchesFuelType = !fuelType || vehicle.fuelType === fuelType;

            return matchesMake && matchesMinPrice && matchesMaxPrice && matchesFuelType;
        });

        this.sortVehicles(sortBy);
        this.renderVehicles();
    }

    sortVehicles(sortBy) {
        switch (sortBy) {
            case 'price-low':
                this.filteredVehicles.sort((a, b) => a.expectedPrice - b.expectedPrice);
                break;
            case 'price-high':
                this.filteredVehicles.sort((a, b) => b.expectedPrice - a.expectedPrice);
                break;
            case 'rating':
                this.filteredVehicles.sort((a, b) => b.conditionRating.stars - a.conditionRating.stars);
                break;
            case 'newest':
            default:
                this.filteredVehicles.sort((a, b) => new Date(b.dateListed) - new Date(a.dateListed));
                break;
        }
    }

    renderVehicles() {
        const container = document.getElementById('vehiclesContainer');
        if (!container) return;
        
        if (this.filteredVehicles.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-car"></i>
                    <h3 class="text-xl font-semibold mb-2">No vehicles found</h3>
                    <p class="mb-4">No vehicles match your current filters.</p>
                    <button onclick="clearFilters()" class="btn btn-primary">
                        Clear Filters
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <div class="vehicles-grid">
                ${this.filteredVehicles.map(vehicle => this.renderVehicleCard(vehicle)).join('')}
            </div>
        `;
    }

    renderVehicleCard(vehicle) {
        const mainImage = vehicle.images && vehicle.images.length > 0 
            ? vehicle.images[0].url || vehicle.images[0]
            : 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=400';

        const stars = '★'.repeat(vehicle.conditionRating?.stars || 3) + '☆'.repeat(5 - (vehicle.conditionRating?.stars || 3));
        const ratingLabel = vehicle.conditionRating?.label || 'Good';

        return `
            <div class="vehicle-card">
                <div class="vehicle-image">
                    <img src="${mainImage}" alt="${vehicle.make} ${vehicle.model}" loading="lazy">
                    <div class="vehicle-price">₹${vehicle.expectedPrice?.toLocaleString() || '0'}</div>
                    <div class="condition-badge">${ratingLabel}</div>
                </div>
                <div class="vehicle-details">
                    <h3 class="vehicle-title">${vehicle.make} ${vehicle.model}</h3>
                    <div class="vehicle-specs">
                        <div>${vehicle.manufacturingYear} • ${vehicle.kilometersDriven?.toLocaleString() || '0'} km</div>
                        <div>${vehicle.fuelType} • ${vehicle.transmissionType}</div>
                        <div>${vehicle.ownership} • ${vehicle.city}</div>
                    </div>
                    <div class="star-rating">
                        <span class="stars">${stars}</span>
                        <span class="rating-label">${ratingLabel}</span>
                    </div>
                    <div class="vehicle-actions">
                        <button class="btn btn-outline" onclick="marketplace.viewVehicleDetails('${vehicle._id}')">
                            View Details
                        </button>
                        <button class="btn btn-primary" onclick="marketplace.contactSeller('${vehicle._id}')">
                            Contact Seller
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    viewVehicleDetails(vehicleId) {
        const vehicle = this.vehicles.find(v => v._id === vehicleId);
        if (!vehicle) return;

        const stars = '★'.repeat(vehicle.conditionRating?.stars || 3) + '☆'.repeat(5 - (vehicle.conditionRating?.stars || 3));
        const ratingLabel = vehicle.conditionRating?.label || 'Good';
        
        // Create image gallery
        const images = vehicle.images || [];
        const mainImage = images.length > 0 ? images[0].url || images[0] : 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=600';
        const thumbnails = images.slice(0, 4).map((img, index) => {
            const imageUrl = img.url || img;
            return `
                <img src="${imageUrl}" alt="${vehicle.make} ${vehicle.model}" 
                     class="thumbnail" onclick="marketplace.setMainImage('${imageUrl}')">
            `;
        }).join('');

        document.getElementById('detailTitle').textContent = `${vehicle.make} ${vehicle.model}`;
        document.getElementById('detailContent').innerHTML = `
            <div class="image-gallery">
                <div class="main-image">
                    <img src="${mainImage}" alt="${vehicle.make} ${vehicle.model}" 
                         id="mainVehicleImage" style="width: 100%; height: 300px; object-fit: cover; border-radius: 0.5rem;">
                </div>
                <div class="thumbnail-grid">
                    ${thumbnails}
                </div>
            </div>

            <div style="background: #e7f3ff; padding: 1.5rem; border-radius: 0.5rem; margin-bottom: 1.5rem;">
                <div style="font-size: 2rem; font-weight: bold; color: #007bff; margin-bottom: 0.5rem;">
                    ₹${vehicle.expectedPrice?.toLocaleString() || '0'}
                </div>
                <div class="star-rating">
                    <span class="stars">${stars}</span>
                    <span class="rating-label" style="font-size: 1rem;">${ratingLabel}</span>
                </div>
            </div>

            <div class="specs-grid">
                <div class="spec-item">
                    <div class="spec-label">Manufacturing Year</div>
                    <div class="spec-value">${vehicle.manufacturingYear}</div>
                </div>
                <div class="spec-item">
                    <div class="spec-label">Kilometers Driven</div>
                    <div class="spec-value">${vehicle.kilometersDriven?.toLocaleString() || '0'} km</div>
                </div>
                <div class="spec-item">
                    <div class="spec-label">Fuel Type</div>
                    <div class="spec-value">${vehicle.fuelType}</div>
                </div>
                <div class="spec-item">
                    <div class="spec-label">Transmission</div>
                    <div class="spec-value">${vehicle.transmissionType}</div>
                </div>
                <div class="spec-item">
                    <div class="spec-label">Ownership</div>
                    <div class="spec-value">${vehicle.ownership}</div>
                </div>
                <div class="spec-item">
                    <div class="spec-label">Location</div>
                    <div class="spec-value">${vehicle.city}</div>
                </div>
            </div>

            <div style="margin-bottom: 1.5rem;">
                <h4 style="font-size: 1.25rem; font-weight: 600; margin-bottom: 0.5rem; color: #1f2937;">Condition Description</h4>
                <p style="color: #6b7280; line-height: 1.6;">${vehicle.conditionDescription || 'No description provided.'}</p>
            </div>

            <div style="background: #f8f9fa; padding: 1.5rem; border-radius: 0.5rem;">
                <h4 style="font-size: 1.25rem; font-weight: 600; margin-bottom: 1rem; color: #1f2937;">Seller Information</h4>
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-bottom: 1rem;">
                    <div>
                        <strong>Name:</strong> ${vehicle.sellerContact?.name || 'N/A'}
                    </div>
                    <div>
                        <strong>Phone:</strong> ${vehicle.sellerContact?.phone || 'N/A'}
                    </div>
                    <div>
                        <strong>Email:</strong> ${vehicle.sellerContact?.email || 'N/A'}
                    </div>
                    <div>
                        <strong>Location:</strong> ${vehicle.city || 'N/A'}
                    </div>
                </div>
                
                <div class="contact-options">
                    <button class="contact-btn phone" onclick="marketplace.contactSeller('${vehicle._id}', 'phone')">
                        <i class="fas fa-phone"></i> Call Seller
                    </button>
                    <button class="contact-btn email" onclick="marketplace.contactSeller('${vehicle._id}', 'email')">
                        <i class="fas fa-envelope"></i> Email Seller
                    </button>
                    <button class="contact-btn whatsapp" onclick="marketplace.contactSeller('${vehicle._id}', 'whatsapp')">
                        <i class="fab fa-whatsapp"></i> WhatsApp
                    </button>
                </div>
            </div>
        `;

        this.openDetailModal();
    }

    setMainImage(imageUrl) {
        const mainImage = document.getElementById('mainVehicleImage');
        if (mainImage) {
            mainImage.src = imageUrl;
        }
    }

    contactSeller(vehicleId, method = null) {
        const vehicle = this.vehicles.find(v => v._id === vehicleId);
        if (!vehicle) return;

        const sellerName = vehicle.sellerContact?.name || 'Seller';
        const sellerPhone = vehicle.sellerContact?.phone || '';
        const sellerEmail = vehicle.sellerContact?.email || '';
        const vehicleName = `${vehicle.make} ${vehicle.model}`;
        const price = vehicle.expectedPrice?.toLocaleString() || '0';

        if (method === 'phone' && sellerPhone) {
            window.open(`tel:${sellerPhone}`);
        } else if (method === 'email' && sellerEmail) {
            const subject = `Regarding ${vehicleName} - ₹${price}`;
            const body = `Hello ${sellerName},\n\nI am interested in your ${vehicleName} listed for ₹${price}. Please provide more details.\n\nThank you.`;
            window.open(`mailto:${sellerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
        } else if (method === 'whatsapp' && sellerPhone) {
            const message = `Hello ${sellerName}, I am interested in your ${vehicleName} listed for ₹${price}. Please provide more details.`;
            window.open(`https://wa.me/${sellerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`);
        } else {
            // Show contact options modal
            this.showContactOptions(vehicle);
        }
    }

    showContactOptions(vehicle) {
        const sellerName = vehicle.sellerContact?.name || 'Seller';
        const sellerPhone = vehicle.sellerContact?.phone || '';
        const sellerEmail = vehicle.sellerContact?.email || '';
        
        const contactHtml = `
            <div style="text-align: center; padding: 2rem;">
                <h3 style="font-size: 1.5rem; font-weight: 600; margin-bottom: 1rem;">Contact ${sellerName}</h3>
                <p style="color: #6b7280; margin-bottom: 2rem;">Choose how you'd like to contact the seller</p>
                
                <div class="contact-options" style="justify-content: center;">
                    ${sellerPhone ? `
                    <button class="contact-btn phone" onclick="marketplace.contactSeller('${vehicle._id}', 'phone')">
                        <i class="fas fa-phone"></i> Call
                    </button>
                    <button class="contact-btn whatsapp" onclick="marketplace.contactSeller('${vehicle._id}', 'whatsapp')">
                        <i class="fab fa-whatsapp"></i> WhatsApp
                    </button>
                    ` : ''}
                    ${sellerEmail ? `
                    <button class="contact-btn email" onclick="marketplace.contactSeller('${vehicle._id}', 'email')">
                        <i class="fas fa-envelope"></i> Email
                    </button>
                    ` : ''}
                </div>
                
                ${!sellerPhone && !sellerEmail ? `
                <p style="color: #ef4444; margin-top: 1rem;">No contact information available for this seller.</p>
                ` : ''}
            </div>
        `;

        // You could implement a custom modal here, or use the existing detail modal
        alert(`Contact ${sellerName}\n\nPhone: ${sellerPhone || 'Not available'}\nEmail: ${sellerEmail || 'Not available'}`);
    }

    async submitVehicleForm(event) {
        event.preventDefault();
        
        // Check if user is logged in
        if (!this.currentUser) {
            this.showError('Please login to list a vehicle');
            window.location.href = '/login';
            return;
        }

        const formData = new FormData(event.target);
        
        // Create FormData for file upload - THIS IS THE FIXED PART
        const submitFormData = new FormData();
        
        // Add all form fields individually (matching backend route expectations)
        submitFormData.append('make', formData.get('make'));
        submitFormData.append('model', formData.get('model'));
        submitFormData.append('manufacturingYear', formData.get('manufacturingYear'));
        submitFormData.append('registrationNumber', formData.get('registrationNumber'));
        submitFormData.append('kilometersDriven', formData.get('kilometersDriven'));
        submitFormData.append('fuelType', formData.get('fuelType'));
        submitFormData.append('transmissionType', formData.get('transmissionType'));
        submitFormData.append('ownership', formData.get('ownership'));
        submitFormData.append('conditionDescription', formData.get('conditionDescription'));
        submitFormData.append('expectedPrice', formData.get('expectedPrice'));
        submitFormData.append('city', formData.get('city'));
        
        // Add seller contact fields individually (NOT as nested object)
        submitFormData.append('sellerName', formData.get('sellerName'));
        submitFormData.append('sellerPhone', formData.get('sellerPhone'));
        submitFormData.append('sellerEmail', formData.get('sellerEmail'));

        // Add image files
        const imageFiles = document.getElementById('vehicleImages').files;
        for (let i = 0; i < imageFiles.length; i++) {
            submitFormData.append('images', imageFiles[i]);
        }

        console.log('Submitting vehicle form data...');

        // Validate required fields
        if (!formData.get('sellerEmail')) {
            this.showError('Seller email is required');
            return;
        }

        try {
            // Send to your backend API with FormData (for file upload)
            const response = await fetch('/api/vehicle-listings', {
                method: 'POST',
                body: submitFormData // No Content-Type header for FormData - browser sets it automatically
            });

            const result = await response.json();

            if (result.success) {
                // Reload vehicles from server to include the new one
                await this.loadVehicles();
                
                this.closeListingModal();
                event.target.reset();
                
                this.showSuccess('Vehicle listed successfully!');
            } else {
                this.showError('Error: ' + result.message);
            }
        } catch (error) {
            console.error('Error listing vehicle:', error);
            this.showError('Error listing vehicle. Please try again.');
        }
    }

    openListingModal() {
        // Check if user is logged in before opening modal
        if (!this.currentUser) {
            this.showError('Please login to list a vehicle');
            window.location.href = '/login';
            return;
        }
        
        // Pre-fill seller information if user is logged in
        if (this.currentUser) {
            document.getElementById('sellerName').value = this.currentUser.username || '';
            document.getElementById('sellerEmail').value = this.currentUser.email || '';
            document.getElementById('sellerPhone').value = this.currentUser.phone || '';
        }
        
        document.getElementById('listingModal').style.display = 'flex';
    }

    closeListingModal() {
        document.getElementById('listingModal').style.display = 'none';
    }

    openDetailModal() {
        document.getElementById('detailModal').style.display = 'flex';
    }

    closeDetailModal() {
        document.getElementById('detailModal').style.display = 'none';
    }

    showError(message) {
        // You can replace this with a better notification system
        alert('Error: ' + message);
    }

    showSuccess(message) {
        // You can replace this with a better notification system
        alert('Success: ' + message);
    }
}

// Global functions for HTML onclick handlers
function openListingModal() {
    marketplace.openListingModal();
}

function closeListingModal() {
    marketplace.closeListingModal();
}

function closeDetailModal() {
    marketplace.closeDetailModal();
}

function clearFilters() {
    document.getElementById('makeFilter').value = '';
    document.getElementById('minPrice').value = '';
    document.getElementById('maxPrice').value = '';
    document.getElementById('fuelType').value = '';
    document.getElementById('sortBy').value = 'newest';
    marketplace.applyFilters();
}

function applyFilters() {
    marketplace.applyFilters();
}

function submitVehicleForm(event) {
    marketplace.submitVehicleForm(event);
}

// Initialize the application
const marketplace = new VehicleMarketplace();

// Close modals when clicking outside
window.onclick = function(event) {
    const listingModal = document.getElementById('listingModal');
    const detailModal = document.getElementById('detailModal');
    
    if (event.target === listingModal) {
        marketplace.closeListingModal();
    }
    if (event.target === detailModal) {
        marketplace.closeDetailModal();
    }
}

// Initialize Feather icons when page loads
document.addEventListener('DOMContentLoaded', function() {
    feather.replace();
});