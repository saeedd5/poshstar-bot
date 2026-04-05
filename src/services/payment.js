import axios from 'axios';

const API_URL = 'https://api.nowpayments.io/v1/invoice';

export const createInvoice = async (amount, orderDescription) => {
  try {
    const response = await axios.post(
      API_URL,
      {
        price_amount: amount,
        price_currency: 'usd', // Base currency
        pay_currency: 'usdttrc20', // Default crypto (user can change usually)
        order_description: orderDescription,
        ipn_callback_url: 'http://your-server-ip/webhook', // Optional for real deployment
      },
      {
        headers: {
          'x-api-key': process.env.NOWPAYMENTS_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Payment Error:', error.response?.data || error.message);
    return null;
  }
};