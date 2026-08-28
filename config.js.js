// config.js - ملف الإعدادات المشترك مع دعم التزامن الكامل
const CONFIG = {
    APP_NAME: 'نظام توصيل الطعام',
    LOCATION: 'أذنا',
    CURRENCY: 'شيكل',
    DELIVERY_FEE: 7,
    DELIVERY_TIME: '20-30 دقيقة',
    STORAGE_KEYS: {
        ORDERS: 'food_orders',
        DRIVER_STATUS: 'driver_status',
        CUSTOMER_INFO: 'customer_info',
        CURRENT_ORDER: 'current_order',
        CURRENT_RESTAURANT: 'current_restaurant',
        CURRENT_DRIVER: 'current_driver',
        DRIVER_STATS: 'driver_stats',
        FAVORITES: 'favorites'
    },
    API: {
        // سيتم استبدالها بعنوان Vercel الفعلي بعد النشر
        BASE_URL: window.location.origin,
        ENDPOINTS: {
            ORDERS: '/api/orders',
            DRIVERS: '/api/drivers',
            RESTAURANTS: '/api/restaurants'
        }
    }
};

// قناة اتصال بين الصفحات (تعمل في نفس المتصفح)
const channel = new BroadcastChannel('food_delivery_channel');

// وظائف مشتركة للتواصل المتزامن
function generateOrderId() {
    return Math.floor(Math.random() * 90000) + 10000;
}

function getOrders() {
    try {
        return JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.ORDERS) || '[]');
    } catch {
        return [];
    }
}

function saveOrders(orders) {
    localStorage.setItem(CONFIG.STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    // إرسال تحديث للصفحات الأخرى
    channel.postMessage({ 
        type: 'ORDERS_UPDATED', 
        orders: orders,
        timestamp: new Date().toISOString()
    });
    // إرسال إلى Vercel API إذا كان متاحاً
    if (window.fetch) {
        fetch(`${CONFIG.API.BASE_URL}/api/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orders })
        }).catch(() => {});
    }
}

function updateOrderStatus(orderId, newStatus, additionalData = {}) {
    const orders = getOrders();
    const orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex !== -1) {
        orders[orderIndex].status = newStatus;
        orders[orderIndex].updatedAt = new Date().toISOString();
        Object.assign(orders[orderIndex], additionalData);
        saveOrders(orders);
        return true;
    }
    return false;
}

function getOrderById(orderId) {
    const orders = getOrders();
    return orders.find(o => o.id === orderId);
}

// إدارة حالة الكباتن
function getDriversStatus() {
    try {
        return JSON.parse(localStorage.getItem(CONFIG.STORAGE_KEYS.DRIVER_STATUS) || '{}');
    } catch {
        return {};
    }
}

function setDriverStatus(driverId, status) {
    const driversStatus = getDriversStatus();
    driversStatus[driverId] = status;
    localStorage.setItem(CONFIG.STORAGE_KEYS.DRIVER_STATUS, JSON.stringify(driversStatus));
    channel.postMessage({ 
        type: 'DRIVERS_STATUS_UPDATED', 
        driversStatus: driversStatus 
    });
}

// الاستماع للتحديثات من الصفحات الأخرى
channel.onmessage = function(event) {
    if (event.data.type === 'ORDERS_UPDATED') {
        // تحديث الواجهات إذا كانت الوظائف موجودة
        if (typeof displayOrders === 'function') {
            displayOrders();
        }
        if (typeof displayRestaurants === 'function') {
            displayRestaurants();
        }
        if (typeof updateStats === 'function') {
            updateStats();
        }
        if (typeof updateOrderTracking === 'function') {
            updateOrderTracking();
        }
    }
    if (event.data.type === 'DRIVERS_STATUS_UPDATED') {
        if (typeof updateDriversList === 'function') {
            updateDriversList();
        }
    }
};

// إعلام بتحميل الصفحة
document.addEventListener('DOMContentLoaded', function() {
    console.log(`${CONFIG.APP_NAME} - جاهز للعمل`);
    channel.postMessage({ 
        type: 'PAGE_LOADED', 
        page: window.location.pathname,
        timestamp: new Date().toISOString()
    });
});

// دالة للاتصال بالـ API (للتوسع المستقبلي)
async function fetchFromAPI(endpoint, options = {}) {
    try {
        const response = await fetch(`${CONFIG.API.BASE_URL}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(options.headers || {})
            }
        });
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        return null;
    }
}

// تصدير للإستخدام
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CONFIG, getOrders, saveOrders, updateOrderStatus, getOrderById, getDriversStatus, setDriverStatus };
}