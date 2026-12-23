import crypto from 'crypto';
import Payment from '../models/Payment.js';
import Payout from '../models/Payout.js';
import Booking from '../models/Booking.js';
import Employer from '../models/Employer.js';
import { env } from '../config/env.js';

/**
 * Verified Razorpay Webhook Handler.
 * Mounted with express.raw({ type: 'application/json' }) BEFORE express.json().
 */
export const handleRazorpayWebhook = async (req, res) => {
  const webhookSecret = env.razorpay.webhookSecret;
  if (!webhookSecret || webhookSecret.includes('your_razorpay_webhook_secret')) {
    return res.status(503).json({ success: false, message: 'Webhook secret not configured.' });
  }

  const signature = req.headers['x-razorpay-signature'];
  if (!signature) {
    return res.status(400).json({ success: false, message: 'Missing signature header.' });
  }

  const rawBody = req.body;
  const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

  const valid =
    expected.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(signature, 'utf8'));

  if (!valid) {
    return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
  }

  try {
    const event = JSON.parse(rawBody.toString('utf8'));
    const eventId = req.headers['x-razorpay-event-id'] || '';
    const eventType = event.event;

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const entity = event.payload?.payment?.entity;
      const orderId = entity?.order_id;
      const paymentId = entity?.id;

      if (orderId) {
        const payment = await Payment.findOne({ razorpayOrderId: orderId });
        if (payment && !payment.webhookVerified) {
          payment.paymentStatus = 'CAPTURED';
          payment.razorpayPaymentId = paymentId || payment.razorpayPaymentId;
          payment.paymentMethod = entity?.method?.toUpperCase() || payment.paymentMethod;
          payment.webhookVerified = true;
          payment.webhookEventId = eventId;
          payment.paidAt = payment.paidAt || new Date();
          await payment.save();

          const booking = await Booking.findById(payment.bookingId);
          if (booking && booking.paymentStatus !== 'PAID') {
            const paid = Math.min(booking.totalAmount, Math.round((booking.amountPaid || 0) + payment.amount));
            const remaining = Math.max(0, Math.round(booking.totalAmount - paid));
            booking.amountPaid = paid;
            booking.remainingAmount = remaining;
            booking.paymentStatus = remaining <= 0 ? 'PAID' : 'PARTIAL';
            booking.payoutStatus = 'PENDING';
            if (payment.purpose === 'BOOKING_ADVANCE' && !booking.advancePaidAt) {
              booking.advancePaidAt = new Date();
              if (booking.status === 'ACCEPTED') {
                booking.status = 'CONFIRMED';
                booking.completionStatus = 'IN_PROGRESS';
              }
            }
            await booking.save();
            await Employer.findByIdAndUpdate(booking.employerId, {
              $inc: { totalSpent: payment.amount },
            });
            const existingPayout = await Payout.findOne({ bookingId: booking._id });
            if (!existingPayout) {
              await Payout.create({
                workerId: booking.workerId,
                workerUserId: booking.workerUserId,
                bookingId: booking._id,
                paymentId: payment._id,
                amount: payment.workerAmount,
                payoutStatus: 'PENDING',
              });
            }
          }
        }
      }
    } else if (eventType === 'payment.failed') {
      const entity = event.payload?.payment?.entity;
      if (entity?.order_id) {
        await Payment.findOneAndUpdate(
          { razorpayOrderId: entity.order_id, paymentStatus: { $nin: ['SUCCESS', 'CAPTURED'] } },
          {
            paymentStatus: 'FAILED',
            failureReason: entity.error_description || 'Payment failed',
            webhookEventId: eventId,
          }
        );
      }
    } else if (eventType === 'refund.processed') {
      const entity = event.payload?.refund?.entity;
      if (entity?.payment_id) {
        await Payment.findOneAndUpdate(
          { razorpayPaymentId: entity.payment_id },
          {
            paymentStatus: 'REFUNDED',
            refundId: entity.id,
            refundAmount: (entity.amount || 0) / 100,
          }
        );
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[RazorpayWebhook] Processing error:', err.message);
    return res.status(500).json({ success: false, message: 'Webhook processing failed.' });
  }
};
