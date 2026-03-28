// script.js
const API_URL = 'https://api.escuelajs.co/api/v1/products';

let allProducts = [];
let filteredProducts = [];
let displayProducts = [];

let currentPage = 1;
let itemsPerPage = 10;
let searchQuery = '';
let currentSort = { column: null, direction: 'asc' }; 

// DOM Elements
const loadingIndicator = document.getElementById('loadingIndicator');
const emptyState = document.getElementById('emptyState');
const tableBody = document.getElementById('tableBody');
const searchInput = document.getElementById('searchInput');
const paginationBox = document.getElementById('paginationBox');
const pageSizeSelect = document.getElementById('pageSizeSelect');

const sortPriceBtn = document.getElementById('sortPriceBtn');
const sortTitleBtn = document.getElementById('sortTitleBtn');

// Initialize On Load
window.addEventListener('DOMContentLoaded', getAll);

async function getAll() {
    try {
        loadingIndicator.classList.remove('hidden');
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Failed to fetch data');
        
        allProducts = await response.json();
        
        // Clean up data formatting anomalies from API if present
        allProducts = allProducts.map(p => {
            let cleanImages = p.images;
            if (cleanImages && cleanImages.length > 0 && typeof cleanImages[0] === 'string' && cleanImages[0].startsWith('[')) {
                try {
                    cleanImages = JSON.parse(cleanImages[0]);
                } catch(e) {}
            }
            return { ...p, images: cleanImages || [] };
        });

        filteredProducts = [...allProducts];
        applyFiltersAndRender();
        
    } catch (error) {
        console.error('Error:', error);
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:red;">Error loading products.</td></tr>`;
    } finally {
        loadingIndicator.classList.add('hidden');
    }
}

// Global functions for inline DOM event handlers
window.handleSearch = function() {
    searchQuery = searchInput.value.toLowerCase().trim();
    currentPage = 1; // reset to page 1
    applyFiltersAndRender();
};

window.handlePageSizeChange = function() {
    itemsPerPage = parseInt(pageSizeSelect.value, 10);
    currentPage = 1;
    applyFiltersAndRender();
};

window.handleSort = function(column) {
    if (currentSort.column === column) {
        // Toggle direction
        currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
    } else {
        currentSort.column = column;
        currentSort.direction = 'asc';
    }
    
    // Update active UI styles for sorting buttons
    document.querySelectorAll('.btn-sort').forEach(btn => btn.classList.remove('active'));
    
    if (column === 'price') {
        sortPriceBtn.classList.add('active');
        const icon = sortPriceBtn.querySelector('i');
        icon.className = currentSort.direction === 'asc' ? 'bx bx-sort-up' : 'bx bx-sort-down';
        // Reset title icon
        sortTitleBtn.querySelector('i').className = 'bx bx-sort-alt-2';
    } else if (column === 'title') {
        sortTitleBtn.classList.add('active');
        const icon = sortTitleBtn.querySelector('i');
        icon.className = currentSort.direction === 'asc' ? 'bx bx-sort-a-z' : 'bx bx-sort-z-a';
        // Reset price icon
        sortPriceBtn.querySelector('i').className = 'bx bx-sort-alt-2';
    }
    
    applyFiltersAndRender();
};

window.goToPage = function(page) {
    currentPage = page;
    applyFiltersAndRender();
};

function applyFiltersAndRender() {
    // 1. Filter
    if (searchQuery) {
        filteredProducts = allProducts.filter(p => 
            p.title.toLowerCase().includes(searchQuery)
        );
    } else {
        filteredProducts = [...allProducts];
    }
    
    // 2. Sort
    if (currentSort.column === 'price') {
        filteredProducts.sort((a, b) => {
            return currentSort.direction === 'asc' ? a.price - b.price : b.price - a.price;
        });
    } else if (currentSort.column === 'title') {
        filteredProducts.sort((a, b) => {
            const tA = a.title.toLowerCase();
            const tB = b.title.toLowerCase();
            if (tA < tB) return currentSort.direction === 'asc' ? -1 : 1;
            if (tA > tB) return currentSort.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }

    // 3. Paginate
    const totalItems = filteredProducts.length;
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    
    if (currentPage > totalPages && totalPages > 0) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;
    
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
    
    displayProducts = filteredProducts.slice(startIndex, endIndex);
    
    // 4. Render Table
    renderTable();
    
    // 5. Update Pagination UI
    renderPagination(totalItems, startIndex, endIndex, totalPages);
}

function renderTable() {
    if (displayProducts.length === 0) {
        tableBody.innerHTML = '';
        emptyState.classList.remove('hidden');
        return;
    }
    
    emptyState.classList.add('hidden');
    let html = '';
    
    displayProducts.forEach((product, index) => {
        // Alternating row colors (1 black row, 1 white row) requirement
        const rowClass = index % 2 === 0 ? 'row-black' : 'row-white';
        
        // Generate html for all images as requested
        const imagesHtml = product.images.map(img => 
            `<img src="${img}" alt="${product.title}" onerror="this.style.display='none'">`
        ).join('');
        
        const categoryName = product.category ? product.category.name : 'Unknown';
        
        html += `
            <tr class="${rowClass}">
                <td>#${product.id}</td>
                <td>
                    <div class="product-images">
                        ${imagesHtml || '<span style="font-size: 0.8em; color: gray">No Image</span>'}
                    </div>
                </td>
                <td>
                    <div class="product-title">${product.title}</div>
                </td>
                <td>
                    <span class="product-category">${categoryName}</span>
                </td>
                <td>
                    <div class="product-price">$${product.price.toLocaleString()}</div>
                </td>
            </tr>
        `;
    });
    
    tableBody.innerHTML = html;
}

function renderPagination(totalItems, startIndex, endIndex, totalPages) {
    if (totalItems === 0) {
        paginationBox.innerHTML = '';
        return;
    }
    
    let paginationHtml = '';
    
    paginationHtml += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})"><i class='bx bx-chevron-left'></i></button>`;
    
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + 4);
    
    if (endPage - startPage < 4) {
        startPage = Math.max(1, endPage - 4);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHtml += `<button class="page-btn ${currentPage === i ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
    }
    
    paginationHtml += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})"><i class='bx bx-chevron-right'></i></button>`;
    
    paginationBox.innerHTML = paginationHtml;
}
