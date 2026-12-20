function capitalize(value: string): string {
  return value.length > 0 ? value[0].toUpperCase() + value.slice(1) : value;
}

export const messages = {
  auth: {
    loginLoading: () => "Logging you in\u2026",
    loginSuccess: (firstName: string) => `Welcome back, ${firstName}`,
    loginFailure: () => "Incorrect email or password",
    signupLoading: () => "Creating your account\u2026",
    signupSuccess: () => "Account created \u2014 check your email to confirm",
    signupFailure: () => "We couldn't create your account",
    logoutLoading: () => "Signing out\u2026",
    logoutSuccess: () => "You've been signed out",
    forgotLoading: () => "Sending reset link\u2026",
    forgotSuccess: (email: string) => `Reset link sent to ${email}`,
    forgotFailure: () => "We couldn't send the link",
    resetLoading: () => "Updating password\u2026",
    resetSuccess: () => "Password updated \u2014 you're logged in",
    resetFailure: () => "This reset link has expired",
    socialLoading: () => "Connecting with Google\u2026",
    socialFailure: () => "We couldn't continue with Google",
    passwordMismatch: () => "Passwords don't match",
    passwordHint: () => "Use at least 8 characters",
    passwordTooShort: () => "Use at least 8 characters",
    emailRequired: () => "Enter your email address",
    invalidEmail: () => "Enter a valid email address",
    accountExists: () =>
      "An account with this email already exists. Log in instead.",
    accountDisabled: () => "Your account is disabled. Contact support.",
    termsRequired: () => "Please agree to the Terms and Privacy Policy",
  },
  wishlist: {
    saved: () => "Saved to wishlist",
    removed: () => "Removed from wishlist",
    loginRequired: () => "Log in to save trips",
  },
  availability: {
    loading: () => "Checking availability\u2026",
    success: (seats: number, date: string) =>
      `${seats} seats left on ${date}`,
    failure: () => "Sold out \u2014 pick another date",
  },
  booking: {
    loading: () => "Sending your booking request\u2026",
    success: (ref: string) => `Booking request sent \u2014 ref ${ref}`,
    failure: () => "Seats just sold out, please pick another date",
    loginRequired: () => "Log in to book this trip",
    invalidSelection: () =>
      "That booking link is invalid. Please choose your date again.",
    departureUnavailable: () =>
      "This departure is no longer available. Please pick another date.",
    rateLimited: () =>
      "You've reached the limit of 5 booking requests per hour. Please try again later.",
    phoneInvalid: () =>
      "Enter a valid India (+91) or Japan (+81) phone number",
    travellersMismatch: () =>
      "Traveller ages must match the selected adults and children",
    travellersRequired: () => "Add details for every traveller",
    specialRequestsLong: () =>
      "Special requests must be 500 characters or fewer",
    currencyUnavailable: () => "This trip isn't available in that currency",
    termsRequired: () => "Please agree to the Terms and Cancellation policy",
    checkForm: () => "Please check the highlighted fields.",
    cancelAlready: () => "This booking is already cancelled",
    cancelNotAllowed: () => "This booking can no longer be cancelled",
    refundNote: () => "Our team will contact you about your refund.",
    cancelLoading: () => "Cancelling\u2026",
    cancelSuccess: (ref: string) => `Booking ${ref} cancelled`,
    cancelFailure: () => "Couldn't cancel this booking",
  },
  account: {
    profileLoading: () => "Saving profile\u2026",
    profileSuccess: () => "Profile updated",
    passwordLoading: () => "Updating password\u2026",
    passwordSuccess: () => "Password updated",
    passwordFailure: () => "We couldn't update your password",
  },
  review: {
    loading: () => "Submitting review\u2026",
    success: () => "Thanks! Your review is awaiting approval",
    failure: () => "Couldn't submit review",
    alreadyReviewed: () => "You've already reviewed this trip",
    notCompleted: () =>
      "You can review this trip after your departure is completed",
    notAllowed: () => "You can't review this booking",
  },
  enquiry: {
    loading: () => "Sending your message\u2026",
    success: () =>
      "Message sent \u2014 we'll reply within one working day",
    failure: () => "Couldn't send your message",
    spamFailure: () => "Something went wrong. Please try again later.",
    tripUnavailable: () =>
      "This trip is no longer available for enquiries.",
  },
  newsletter: {
    loading: () => "Subscribing\u2026",
    success: () => "You're subscribed",
    alreadySubscribed: () => "You're already subscribed",
    rateLimited: () => "Please try again later.",
    failure: () => "Couldn't subscribe",
  },
  admin: {
    loading: (entity: string) => `Saving ${entity}\u2026`,
    saved: (entity: string) => `${capitalize(entity)} saved`,
    created: (entity: string) => `${capitalize(entity)} created`,
    deleted: (entity: string) => `${capitalize(entity)} deleted`,
    published: (entity: string) => `${capitalize(entity)} published`,
    movedToDrafts: (entity: string) =>
      `${capitalize(entity)} moved to drafts`,
    failure: (entity: string, reason: string) =>
      `Couldn't save ${entity}: ${reason}`,
    bookingLoading: () => "Updating booking\u2026",
    bookingStatus: (ref: string, status: string) =>
      `Booking ${ref} marked ${status}`,
    bookingFailure: (reason: string) => `Not allowed: ${reason}`,
    paymentLoading: () => "Recording payment\u2026",
    paymentSuccess: (amount: string) =>
      `Payment of ${amount} recorded`,
    paymentFailure: () => "Couldn't record payment",
    paymentCurrencyMismatch: () =>
      "Payment currency must match the booking currency",
    paymentPaid: (ref: string) => `Booking ${ref} is now fully paid`,
    paymentExcess: (amount: string) =>
      `This is ${amount} more than the balance due.`,
    paymentFuture: () => "Payment date cannot be in the future",
    paymentLookupLoading: () => "Finding booking\u2026",
    paymentBookingNotFound: () => "Booking not found",
    paymentRefundLoading: () => "Recording refund\u2026",
    paymentRefundSuccess: (amount: string) =>
      `Refund of ${amount} recorded`,
    paymentRefundFailure: () => "Couldn't record refund",
    paymentRefundExceeds: (amount: string) =>
      `Refund cannot exceed ${amount}`,
    paymentReasonRequired: () => "Choose or enter a refund reason",
    bookingCreated: (ref: string) => `Booking ${ref} created`,
    bookingCreating: () => "Creating booking\u2026",
    bookingMoved: (ref: string, date: string) =>
      `Booking ${ref} moved to ${date}`,
    noteLoading: () => "Adding note\u2026",
    noteSaved: () => "Note added",
    noteRequired: () => "Add a note before saving",
    clientLookupLoading: () => "Looking up client\u2026",
    clientFound: (name: string) => `Client found: ${name}`,
    clientCreating: () => "Creating client account\u2026",
    clientCreated: (name: string) => `Client account created for ${name}`,
    clientNotFound: () => "No client account found for this email",
    clientExists: () => "A client account with this email already exists",
    clientCreateFailure: () => "Couldn't create the client account",
    userLoading: () => "Saving user\u2026",
    userRoleChanged: (name: string, role: string) =>
      `${name} is now ${role}`,
    userDisabled: (name: string) => `${name} is now disabled`,
    userEnabled: (name: string) => `${name} is now active`,
    enquiryLoading: () => "Updating enquiry\u2026",
    enquiryUpdated: () => "Enquiry updated",
    enquiryReply: () => "Reply by email",
    reviewLoading: () => "Updating review\u2026",
    reviewApproved: () => "Review approved",
    reviewHidden: () => "Review hidden",
    reviewRestored: () => "Review restored to pending",
  },
  realtime: {
    bookingStatus: (ref: string, status: string) =>
      `Your booking ${ref} is now ${status}`,
    newBooking: (ref: string) => `New booking ${ref} just came in`,
    newEnquiry: (name?: string) =>
      name ? `New enquiry from ${name}` : "New enquiry received",
    newPayment: () => "New payment recorded",
    newReview: () => "New review submitted",
    priceUpdated: () => "The price was updated",
    tripUnavailable: () => "This trip is no longer available",
    live: () => "Live",
    connecting: () => "Connecting",
    offline: () => "Offline",
  },
  email: {
    templatesSaved: () => "Email templates updated",
    resendQueued: () => "Resend queued — refresh to see the result",
    resendBusy: () => "Resending\u2026",
    resendFailed: () => "Couldn't queue that email",
  },
  content: {
    loading: () => "Saving content\u2026",
    saved: () => "Content saved",
    offerSaved: () => "Offer saved",
    offerDeleted: () => "Offer deleted",
    faqSaved: () => "FAQ saved",
    faqDeleted: () => "FAQ deleted",
    reordered: () => "Order updated",
  },
  upload: {
    loading: () => "Uploading image\u2026",
    success: () => "Image uploaded",
    failure: () => "Image must be JPG/PNG/WebP under 5 MB",
    brochureLoading: () => "Uploading brochure\u2026",
    brochureSuccess: () => "Brochure uploaded",
    brochureFailure: () => "Brochure must be a PDF under 10 MB",
  },
  trips: {
    loading: () => "Saving trip\u2026",
    saved: () => "Trip saved",
    created: () => "Trip created",
    published: () => "Trip published \u2014 it's live on the site",
    movedToDrafts: () => "Moved to drafts",
    archived: () => "Trip archived",
    deleted: () => "Trip deleted",
    duplicated: () => "Trip duplicated as draft",
    deleteBlocked: () =>
      "This trip has bookings, so it can't be deleted. Archive it instead.",
    publishBlocked: (labels: string) =>
      `Can't publish yet: ${labels}`,
    slugTaken: () => "Slug is already used",
    slugAvailable: () => "Slug available",
    stale: () => "This trip was changed by someone else. Reload to continue.",
    archivedPublish: () => "Restore this trip to drafts before publishing it.",
    notFound: () => "Trip not found",
  },
  departures: {
    loading: () => "Saving departure\u2026",
    created: () => "Departure added",
    bulkCreated: (count: number) =>
      `${count} ${count === 1 ? "departure" : "departures"} added`,
    bulkNone: () => "No new departures added \u2014 duplicates were skipped",
    updated: () => "Departure updated",
    opened: () => "Sales opened",
    closed: () => "Sales closed",
    deleted: () => "Departure deleted",
    belowBooked: (booked: number) => `Already ${booked} booked`,
    hasBookings: () => "This departure has bookings. Close sales instead.",
    duplicate: (date: string) => `A departure already exists on ${date}`,
    pastDate: () => "Departures cannot be scheduled in the past",
    tripNotFound: () => "Trip not found",
    departureNotFound: () => "Departure not found",
    noDates: () => "No departures match this schedule",
    existingBookingsNote: () =>
      "Changing the price override does not change existing bookings \u2014 they keep their original price.",
  },
  destinations: {
    loading: () => "Saving destination\u2026",
    saved: () => "Destination saved",
    hidden: (name: string) => `${name} is now hidden from the site`,
    live: (name: string) => `${name} is now live`,
    hideConfirm: (name: string, publishedTrips: number) =>
      `This hides ${name} and its ${publishedTrips} published trips from the site.`,
    notFound: () => "Destination not found",
  },
  network: {
    offline: () => "You appear to be offline",
  },
  currency: {
    loading: () => "Updating currency\u2026",
    switchedJpy: () => "Prices now shown in Japanese yen (\u00a5)",
    switchedInr: () => "Prices now shown in Indian rupees (\u20b9)",
  },
  common: {
    savedJustNow: () => "Saved just now",
    genericFailure: () => "Something went wrong. Please try again.",
    authRequired: () => "You must be signed in to do that.",
    adminRequired: () => "You don't have permission to do that.",
  },
} as const;
