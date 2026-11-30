function matchesTicketReference(value, ticketId) {
  const text = String(value || "");
  const id = String(ticketId || "").trim();
  if (!text || !id) return false;

  // مطابقة صيغة الفاتورة المرتبطة بالبلاغ أو حدود رقم البلاغ لتجنب التطابق العرضي مع أرقام قصيرة
  const escapedId = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const exactBoundaryRegex = new RegExp(`(^|[^A-Za-z0-9_-])${escapedId}([^A-Za-z0-9_-]|$)`);
  return exactBoundaryRegex.test(text);
}

export function getTicketSettlementState(ticket, invoices = [], expenses = []) {
  const ticketId = ticket?.id;
  if (!ticketId) {
    return {
      isSettledAndIssued: false,
      hasPartialPayment: false,
      hasRemainingPayout: false,
      shouldHideFromNewExpense: false,
      linkedInvoices: [],
      linkedExpenses: [],
      paidAmount: 0,
      spentAmount: 0,
      targetFee: 0,
      remainingAmount: 0,
      remainingPayoutToVendor: 0,
    };
  }

  const linkedInvoices = (invoices || []).filter((inv) => {
    const invId = String(inv?.id || "");
    const invType = String(inv?.type || "");
    return matchesTicketReference(invId, ticketId) || matchesTicketReference(invType, ticketId);
  });

  const linkedExpenses = (expenses || []).filter(
    (exp) => String(exp?.ticketId || "").trim() === String(ticketId).trim()
  );

  const hasIssuedExpenseVoucher =
    linkedExpenses.length > 0 || Boolean(ticket?.expenseVoucherIssued);

  const paidAmount = linkedInvoices.reduce((sum, inv) => {
    const total = Number(inv?.amount) || 0;
    const rawPaid =
      inv?.paidAmount !== undefined && inv?.paidAmount !== null
        ? Number(inv.paidAmount) || 0
        : inv?.status === "مدفوع"
          ? total
          : 0;
    return sum + Math.min(total, Math.max(0, rawPaid));
  }, 0);

  const totalInvoicedAmount = linkedInvoices.reduce(
    (sum, inv) => sum + (Number(inv.amount) || 0),
    0
  );

  const targetFee =
    Number(ticket?.serviceFee) > 0
      ? Number(ticket.serviceFee)
      : totalInvoicedAmount;

  const spentAmount = linkedExpenses.reduce(
    (sum, exp) => sum + (Number(exp.amount) || 0),
    0
  );

  const remainingAmount = Math.max(0, targetFee - paidAmount);
  const remainingPayoutToVendor = Math.max(0, targetFee - spentAmount);
  const hasRemainingPayout = targetFee > 0 && remainingPayoutToVendor > 0;

  // سداد جزئي: يوجد مبلغ محصّل أكبر من صفر ولكن لم يكتمل كامل المبلغ المستهدف أو الفواتير
  const hasPartialPayment =
    paidAmount > 0 &&
    (remainingAmount > 0 || (linkedInvoices.length > 0 && paidAmount < totalInvoicedAmount));

  const isFullySettled =
    targetFee > 0
      ? paidAmount >= targetFee && remainingAmount === 0
      : linkedInvoices.length > 0 && paidAmount >= totalInvoicedAmount;

  const isSettledAndIssued =
    hasIssuedExpenseVoucher && isFullySettled && !hasRemainingPayout && !hasPartialPayment;

  const shouldHideFromNewExpense =
    isSettledAndIssued && !hasPartialPayment && !hasRemainingPayout;

  return {
    isSettledAndIssued,
    hasPartialPayment,
    hasRemainingPayout,
    shouldHideFromNewExpense,
    linkedInvoices,
    linkedExpenses,
    paidAmount,
    spentAmount,
    targetFee,
    remainingAmount,
    remainingPayoutToVendor,
  };
}

export function getAvailableTicketsForExpense(
  tickets = [],
  invoices = [],
  expenses = [],
  editingTicketId = ""
) {
  return (tickets || []).filter((ticket) => {
    if (editingTicketId && ticket.id === editingTicketId) return true;
    const state = getTicketSettlementState(ticket, invoices, expenses);
    return !state.shouldHideFromNewExpense;
  });
}

export function getVendorBalanceSummary(expense, allExpenses = [], tickets = []) {
  const totalAmount = Number(expense?.amount) || 0;
  if (!expense?.ticketId) {
    return {
      targetFee: totalAmount,
      spentOnTicket: totalAmount,
      remainingToPay: 0,
    };
  }

  const matchedTicket = (tickets || []).find((t) => t.id === expense.ticketId);
  const targetFee =
    Number(matchedTicket?.serviceFee) > 0
      ? Number(matchedTicket.serviceFee)
      : totalAmount;

  const spentOnTicket = (allExpenses || [])
    .filter((e) => e.ticketId === expense.ticketId)
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  return {
    targetFee,
    spentOnTicket,
    remainingToPay: Math.max(0, targetFee - spentOnTicket),
  };
}
