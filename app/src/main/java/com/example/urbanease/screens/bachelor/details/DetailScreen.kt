package com.example.urbanease.screens.bachelor.details

import android.annotation.SuppressLint
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.wrapContentHeight
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Call
import androidx.compose.material.icons.filled.Email
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.StarBorder
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.foundation.clickable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavController
import coil.compose.rememberAsyncImagePainter
import com.example.urbanease.R
import com.example.urbanease.components.FullScreenImageViewer
import com.example.urbanease.model.Property
import com.example.urbanease.model.MUser
import com.example.urbanease.repository.BookingResult
import com.example.urbanease.ui.theme.BrandGreen
import java.text.NumberFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@SuppressLint("UnusedMaterial3ScaffoldPaddingParameter")
@Composable
fun DetailScreen(
    navController: NavController,
    propertyId: String,
    viewModel: DetailViewModel = hiltViewModel(),
) {
    val context = LocalContext.current
    val uiState = viewModel.uiState
    val ad = uiState.property
    val isLoading = uiState.isLoading
    val isBooking = uiState.isBooking
    val existingRequest = uiState.existingRequest
    val ownerInfo = uiState.ownerInfo

    LaunchedEffect(propertyId) {
        viewModel.loadPropertyDetails(propertyId)
    }

    if (isLoading) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            CircularProgressIndicator(color = BrandGreen)
        }
    } else if (ad == null) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Text("Property not found")
        }
    } else {
        val property = ad
        val isApplied = existingRequest != null
        val canBook = (property.approvalStatus == Property.APPROVAL_APPROVED) &&
            (property.propertyStatus == Property.PROPERTY_AVAILABLE)
        var galleryIndex by remember { mutableStateOf<Int?>(null) }

        galleryIndex?.let { index ->
            FullScreenImageViewer(
                images = property.imageUrls,
                initialIndex = index,
                onDismiss = { galleryIndex = null }
            )
        }

        Scaffold(
            topBar = {
                TopAppBar(
                    modifier = Modifier.statusBarsPadding(),
                    title = {
                        Text(
                            "UrbanEase",
                            fontWeight = FontWeight.SemiBold,
                            color = Color(0xFF134A4D)
                        )
                    },
                    navigationIcon = {
                        IconButton(onClick = { navController.popBackStack() }) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = "Back",
                                tint = Color(0xFF134A4D)
                            )
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Color(0xFFF5EFE6))
                )
            },
            bottomBar = {
                if (!isApplied) {
                    Surface(
                        modifier = Modifier.fillMaxWidth(),
                        shadowElevation = 16.dp,
                        color = Color.White
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 20.dp, vertical = 16.dp)
                                .navigationBarsPadding(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Column {
                                Text(
                                    text = "TOTAL / MONTHLY",
                                    color = Color(0xFF6E675C),
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.SemiBold,
                                    letterSpacing = 1.sp
                                )
                                Text(
                                    text = "₹${formatRent(property.rent)}",
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 30.sp,
                                    color = Color(0xFF2B2A26)
                                )
                            }
                            Button(
                                onClick = {
                                    viewModel.bookProperty { result ->
                                        Toast.makeText(
                                            context,
                                            bookingMessage(result),
                                            Toast.LENGTH_LONG
                                        ).show()
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = Color(0xFF1D6A6E),
                                    contentColor = Color.White
                                ),
                                shape = RoundedCornerShape(20.dp),
                                modifier = Modifier
                                    .height(54.dp)
                                    .width(172.dp),
                                enabled = !isBooking && canBook
                            ) {
                                if (isBooking) {
                                    CircularProgressIndicator(
                                        modifier = Modifier.size(24.dp),
                                        color = Color.White,
                                        strokeWidth = 2.dp
                                    )
                                } else {
                                    Text(
                                        if (canBook) "Book Now" else "Unavailable",
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 16.sp
                                    )
                                }
                            }
                        }
                    }
                }
            }
        ) { paddingValues ->
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0xFFF5EFE6))
                    .padding(paddingValues)
                    .verticalScroll(rememberScrollState())
            ) {
                PropertyImageGallery(
                    property = property,
                    onImageClick = { index -> galleryIndex = index }
                )
                Spacer(modifier = Modifier.height(20.dp))

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 20.dp)
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        ListingBadge(
                            text = "NEW LISTING",
                            containerColor = Color(0xFFF6E6CB),
                            textColor = Color(0xFF8A5A14)
                        )
                        ListingBadge(
                            text = "VERIFIED",
                            containerColor = Color(0xFFDCEBE8),
                            textColor = Color(0xFF1D6A6E)
                        )
                    }

                    Spacer(modifier = Modifier.height(16.dp))
                    Text(
                        text = property.title,
                        fontSize = 31.sp,
                        fontWeight = FontWeight.ExtraBold,
                        color = Color(0xFF2B2A26),
                        lineHeight = 36.sp
                    )
                    Spacer(modifier = Modifier.height(10.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.LocationOn,
                            contentDescription = null,
                            tint = Color(0xFF6E675C),
                            modifier = Modifier.size(17.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = property.location,
                            color = Color(0xFF6E675C),
                            fontSize = 15.sp
                        )
                    }

                    Spacer(modifier = Modifier.height(22.dp))
                    RentOverviewCard(property = property)

                    if (isApplied) {
                        Spacer(modifier = Modifier.height(24.dp))
                        OwnerDetailsCard(ownerInfo, property, existingRequest?.status)
                    }

                    Spacer(modifier = Modifier.height(28.dp))
                    SectionTitle("Property Details")
                    Spacer(modifier = Modifier.height(14.dp))
                    PropertyInfoGrid(property = property)

                    if (property.hasListingExtras()) {
                        Spacer(modifier = Modifier.height(28.dp))
                        SectionTitle("Amenities & Features")
                        Spacer(modifier = Modifier.height(14.dp))
                        AmenitiesSection(property = property)
                    }

                    Spacer(modifier = Modifier.height(28.dp))
                    SectionTitle("The Experience")
                    Spacer(modifier = Modifier.height(12.dp))
                    SectionCard {
                        Text(
                            text = property.description.ifBlank {
                                "A comfortable rental with clear pricing, essential features, and direct access to the owner after you apply."
                            },
                            color = Color(0xFF374151),
                            fontSize = 16.sp,
                            lineHeight = 28.sp
                        )
                    }

                    Spacer(modifier = Modifier.height(28.dp))
                    SectionTitle("Location")
                    Spacer(modifier = Modifier.height(12.dp))
                    SectionCard {
                        Text(
                            text = property.location,
                            color = Color(0xFF2B2A26),
                            fontSize = 18.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Apply to unlock the owner contact details and continue the conversation directly for this property.",
                            color = Color(0xFF6E675C),
                            fontSize = 14.sp,
                            lineHeight = 22.sp
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Surface(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(180.dp),
                            shape = RoundedCornerShape(24.dp),
                            color = Color(0xFFDCEBE8)
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                PropertyImage(
                                    imageUrl = property.imageUrls.firstOrNull(),
                                    modifier = Modifier.fillMaxSize()
                                )
                                Surface(
                                    shape = CircleShape,
                                    color = Color(0xFF1D6A6E),
                                    shadowElevation = 6.dp
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(52.dp)
                                            .border(4.dp, Color.White, CircleShape),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Home,
                                            contentDescription = null,
                                            tint = Color.White,
                                            modifier = Modifier.size(24.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(28.dp))
                    SectionTitle("Ratings & Reviews")
                    Spacer(modifier = Modifier.height(12.dp))
                    ReviewsSection(
                        uiState = uiState,
                        canReview = isApplied,
                        existingRating = viewModel.myReview?.rating ?: 0,
                        existingComment = viewModel.myReview?.comment ?: "",
                        onSubmit = { rating, comment ->
                            viewModel.submitReview(rating, comment) { success ->
                                Toast.makeText(
                                    context,
                                    if (success) "Review submitted"
                                    else "Couldn't submit review. Check your connection or permissions.",
                                    Toast.LENGTH_LONG
                                ).show()
                            }
                        }
                    )

                    Spacer(modifier = Modifier.height(if (isApplied) 36.dp else 120.dp))
                }
            }
        }
    }
}

@Composable
private fun StarRow(rating: Int, size: Int = 16) {
    Row {
        repeat(5) { i ->
            Icon(
                imageVector = if (i < rating) Icons.Default.Star else Icons.Default.StarBorder,
                contentDescription = null,
                tint = Color(0xFFFFB300),
                modifier = Modifier.size(size.dp)
            )
        }
    }
}

@Composable
private fun ReviewsSection(
    uiState: com.example.urbanease.screens.bachelor.details.DetailUiState,
    canReview: Boolean,
    existingRating: Int,
    existingComment: String,
    onSubmit: (Int, String) -> Unit
) {
    SectionCard {
        if (uiState.reviewCount == 0) {
            Text(
                text = "No reviews yet.",
                color = Color(0xFF6E675C),
                fontSize = 14.sp
            )
        } else {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    text = String.format(Locale.getDefault(), "%.1f", uiState.averageRating),
                    fontSize = 34.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = Color(0xFF2B2A26)
                )
                Spacer(modifier = Modifier.width(12.dp))
                Column {
                    StarRow(rating = uiState.averageRating.toInt(), size = 18)
                    Text(
                        text = "${uiState.reviewCount} review${if (uiState.reviewCount == 1) "" else "s"}",
                        color = Color(0xFF6E675C),
                        fontSize = 13.sp
                    )
                }
            }
            Spacer(modifier = Modifier.height(16.dp))
            uiState.reviews.forEach { review ->
                Column(modifier = Modifier.padding(vertical = 8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            review.reviewerName.ifBlank { "Tenant" },
                            fontWeight = FontWeight.Bold,
                            fontSize = 14.sp,
                            color = Color(0xFF2B2A26)
                        )
                        StarRow(rating = review.rating, size = 14)
                    }
                    if (review.comment.isNotBlank()) {
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(review.comment, color = Color(0xFF2B2A26), fontSize = 14.sp, lineHeight = 20.sp)
                    }
                }
            }
        }

        if (canReview) {
            Spacer(modifier = Modifier.height(16.dp))
            ReviewComposer(
                initialRating = existingRating,
                initialComment = existingComment,
                isSubmitting = uiState.isSubmittingReview,
                onSubmit = onSubmit
            )
        }
    }
}

@Composable
private fun ReviewComposer(
    initialRating: Int,
    initialComment: String,
    isSubmitting: Boolean,
    onSubmit: (Int, String) -> Unit
) {
    var rating by remember(initialRating) { mutableStateOf(initialRating) }
    var comment by remember(initialComment) { mutableStateOf(initialComment) }

    Surface(
        modifier = Modifier.fillMaxWidth(),
        color = Color(0xFFF5EFE6),
        shape = RoundedCornerShape(18.dp),
        border = BorderStroke(1.dp, Color(0xFFE2D6C4))
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(
                if (initialRating > 0) "Update your review" else "Write a review",
                fontWeight = FontWeight.Bold,
                fontSize = 15.sp,
                color = Color(0xFF2B2A26)
            )
            Spacer(modifier = Modifier.height(10.dp))
            Row {
                repeat(5) { i ->
                    IconButton(onClick = { rating = i + 1 }, modifier = Modifier.size(36.dp)) {
                        Icon(
                            imageVector = if (i < rating) Icons.Default.Star else Icons.Default.StarBorder,
                            contentDescription = "Rate ${i + 1}",
                            tint = Color(0xFFFFB300),
                            modifier = Modifier.size(28.dp)
                        )
                    }
                }
            }
            Spacer(modifier = Modifier.height(8.dp))
            androidx.compose.material3.OutlinedTextField(
                value = comment,
                onValueChange = { comment = it },
                placeholder = { Text("Share your experience (optional)", color = Color(0xFF6E675C)) },
                modifier = Modifier.fillMaxWidth(),
                minLines = 2,
                colors = androidx.compose.material3.OutlinedTextFieldDefaults.colors(
                    focusedTextColor = Color(0xFF2B2A26),
                    unfocusedTextColor = Color(0xFF2B2A26),
                    focusedContainerColor = Color.White,
                    unfocusedContainerColor = Color.White,
                    focusedBorderColor = Color(0xFF1D6A6E),
                    unfocusedBorderColor = Color(0xFFE2D6C4),
                    cursorColor = Color(0xFF1D6A6E)
                )
            )
            Spacer(modifier = Modifier.height(12.dp))
            Button(
                onClick = { onSubmit(rating, comment) },
                enabled = !isSubmitting && rating >= 1,
                modifier = Modifier.fillMaxWidth().height(48.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color(0xFF1D6A6E),
                    contentColor = Color.White
                )
            ) {
                if (isSubmitting) {
                    CircularProgressIndicator(
                        color = Color.White,
                        strokeWidth = 2.dp,
                        modifier = Modifier.size(20.dp)
                    )
                } else {
                    Text("Submit Review", fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

@Composable
fun PropertyImageGallery(property: Property, onImageClick: (Int) -> Unit = {}) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(260.dp)
            .padding(horizontal = 20.dp),
        horizontalArrangement = Arrangement.spacedBy(10.dp)
    ) {
        PropertyImage(
            imageUrl = property.imageUrls.firstOrNull(),
            modifier = Modifier
                .weight(1.5f)
                .fillMaxHeight(),
            shape = RoundedCornerShape(24.dp),
            onClick = { onImageClick(0) }
        )

        Column(
            modifier = Modifier
                .weight(1f)
                .fillMaxHeight(),
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            PropertyImage(
                imageUrl = property.imageUrls.getOrNull(1) ?: property.imageUrls.firstOrNull(),
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f),
                shape = RoundedCornerShape(16.dp),
                onClick = { onImageClick(if (property.imageUrls.size > 1) 1 else 0) }
            )
            Box(modifier = Modifier.weight(1f)) {
                PropertyImage(
                    imageUrl = property.imageUrls.getOrNull(2) ?: property.imageUrls.firstOrNull(),
                    modifier = Modifier.fillMaxSize(),
                    shape = RoundedCornerShape(16.dp),
                    onClick = { onImageClick(if (property.imageUrls.size > 2) 2 else 0) }
                )
                if (property.imageUrls.size > 3) {
                    Surface(
                        modifier = Modifier.align(Alignment.Center),
                        shape = RoundedCornerShape(14.dp),
                        color = Color.Black.copy(alpha = 0.42f)
                    ) {
                        Text(
                            text = "+${property.imageUrls.size - 2}",
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                            color = Color.White,
                            fontWeight = FontWeight.Bold,
                            fontSize = 20.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun PropertyImage(
    imageUrl: String?,
    modifier: Modifier,
    shape: RoundedCornerShape = RoundedCornerShape(24.dp),
    onClick: (() -> Unit)? = null
) {
    Surface(
        modifier = if (onClick != null) modifier.clickable { onClick() } else modifier,
        shape = shape,
        color = Color(0xFFEDE4D6)
    ) {
        if (!imageUrl.isNullOrBlank()) {
            Image(
                painter = rememberAsyncImagePainter(imageUrl),
                contentDescription = null,
                modifier = Modifier.fillMaxSize(),
                contentScale = ContentScale.Crop
            )
        } else {
            Image(
                painter = painterResource(id = R.drawable.houseimage),
                contentDescription = null,
                modifier = Modifier.fillMaxSize(),
                contentScale = ContentScale.Crop
            )
        }
    }
}

@Composable
fun ListingBadge(text: String, containerColor: Color, textColor: Color) {
    Surface(
        shape = RoundedCornerShape(999.dp),
        color = containerColor
    ) {
        Text(
            text = text,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
            color = textColor,
            fontSize = 11.sp,
            fontWeight = FontWeight.SemiBold,
            letterSpacing = 0.8.sp
        )
    }
}

@Composable
fun RentOverviewCard(property: Property) {
    SectionCard {
        Text(
            text = "MONTHLY RENT",
            color = Color(0xFF2B2A26),
            fontSize = 13.sp,
            fontWeight = FontWeight.SemiBold,
            letterSpacing = 1.4.sp
        )
        Spacer(modifier = Modifier.height(12.dp))
        Row(verticalAlignment = Alignment.Bottom) {
            Text(
                text = "₹${formatRent(property.rent)}",
                color = Color(0xFF1D6A6E),
                fontSize = 38.sp,
                fontWeight = FontWeight.ExtraBold
            )
            Spacer(modifier = Modifier.width(6.dp))
            Text(
                text = "/mo",
                color = Color(0xFF2B2A26),
                fontSize = 20.sp,
                fontWeight = FontWeight.Medium
            )
        }
        Spacer(modifier = Modifier.height(20.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            OverviewStat(value = property.rooms.toString(), label = "BEDS")
            OverviewStat(value = property.bathrooms.toString(), label = "BATHS")
            OverviewStat(value = property.floorNo.ifBlank { "-" }, label = "FLOOR")
        }
    }
}

@Composable
fun OverviewStat(value: String, label: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(
            text = value,
            color = Color(0xFF2B2A26),
            fontSize = 24.sp,
            fontWeight = FontWeight.Bold
        )
        Text(
            text = label,
            color = Color(0xFF6E675C),
            fontSize = 11.sp,
            fontWeight = FontWeight.Medium,
            letterSpacing = 0.8.sp
        )
    }
}

@Composable
fun SectionTitle(text: String) {
    Text(
        text = text,
        fontSize = 18.sp,
        fontWeight = FontWeight.Bold,
        color = Color(0xFF2B2A26)
    )
}

@Composable
fun SectionCard(content: @Composable ColumnScope.() -> Unit) {
    Surface(
        modifier = Modifier.fillMaxWidth(),
        color = Color.White,
        shape = RoundedCornerShape(26.dp),
        border = BorderStroke(1.dp, Color(0xFFE2D6C4))
    ) {
        Column(modifier = Modifier.padding(20.dp), content = content)
    }
}

@Composable
fun PropertyInfoGrid(property: Property) {
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            PropertyInfoCard(
                modifier = Modifier.weight(1f),
                icon = Icons.Default.Home,
                label = "Bedrooms",
                value = "${property.rooms} BHK"
            )
            PropertyInfoCard(
                modifier = Modifier.weight(1f),
                icon = Icons.Default.Info,
                label = "Bathrooms",
                value = property.bathrooms.toString()
            )
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            PropertyInfoCard(
                modifier = Modifier.weight(1f),
                icon = Icons.Default.LocationOn,
                label = "Floor",
                value = property.floorNo.ifBlank { "Not specified" }
            )
            PropertyInfoCard(
                modifier = Modifier.weight(1f),
                icon = Icons.Default.Person,
                label = "Furnishing",
                value = property.furnishing.ifBlank { "Not specified" }
            )
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            PropertyInfoCard(
                modifier = Modifier.weight(1f),
                icon = Icons.Default.Info,
                label = "Availability",
                value = property.propertyStatus.replaceFirstChar {
                    if (it.isLowerCase()) it.titlecase(Locale.getDefault()) else it.toString()
                }
            )
            PropertyInfoCard(
                modifier = Modifier.weight(1f),
                icon = Icons.Default.LocationOn,
                label = "Area",
                value = property.location
            )
        }
    }
}

@Composable
fun PropertyInfoCard(
    modifier: Modifier = Modifier,
    icon: ImageVector,
    label: String,
    value: String
) {
    Surface(
        modifier = modifier.wrapContentHeight(),
        color = Color.White,
        shape = RoundedCornerShape(20.dp),
        border = BorderStroke(1.dp, Color(0xFFE2D6C4))
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Surface(
                modifier = Modifier.size(40.dp),
                shape = RoundedCornerShape(12.dp),
                color = Color(0xFFDCEBE8)
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = Color(0xFF1D6A6E),
                        modifier = Modifier.size(18.dp)
                    )
                }
            }
            Spacer(modifier = Modifier.height(14.dp))
            Text(
                text = label,
                color = Color(0xFF6E675C),
                fontSize = 12.sp
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = value,
                color = Color(0xFF2B2A26),
                fontSize = 15.sp,
                fontWeight = FontWeight.SemiBold
            )
        }
    }
}

@Composable
fun OwnerDetailsCard(owner: MUser?, property: Property, bookingStatus: String?) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        border = BorderStroke(1.dp, Color(0xFFDCEBE8))
    ) {
        Column(modifier = Modifier.padding(18.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "Owner Contact Information",
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFF2B2A26),
                    modifier = Modifier.weight(1f)
                )
                if (!bookingStatus.isNullOrBlank()) {
                    ListingBadge(
                        text = "ENQUIRED",
                        containerColor = Color(0xFFDCEBE8),
                        textColor = Color(0xFF1D6A6E)
                    )
                }
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "You have already requested this property. You can now contact the owner directly.",
                fontSize = 14.sp,
                color = Color(0xFF6E675C),
                lineHeight = 21.sp
            )
            Spacer(modifier = Modifier.height(14.dp))

            if (owner != null) {
                ContactRow(Icons.Default.Person, owner.displayName)
                ContactRow(Icons.Default.Call, owner.phoneNumber)
                ContactRow(Icons.Default.Email, owner.email.ifBlank { "Not provided" })
                ContactRow(Icons.Default.LocationOn, property.location)
            } else {
                CircularProgressIndicator(modifier = Modifier.size(24.dp), color = BrandGreen)
            }
        }
    }
}

@Composable
fun ContactRow(icon: ImageVector, text: String) {
    Row(
        modifier = Modifier.padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Surface(
            modifier = Modifier.size(38.dp),
            shape = RoundedCornerShape(12.dp),
            color = Color(0xFFDCEBE8)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = Color(0xFF1D6A6E),
                    modifier = Modifier.size(18.dp)
                )
            }
        }
        Spacer(modifier = Modifier.width(12.dp))
        Text(
            text = text,
            color = Color(0xFF2B2A26),
            fontSize = 15.sp,
            modifier = Modifier.widthIn(min = 0.dp)
        )
    }
}

private fun formatRent(rent: Long): String {
    return NumberFormat.getNumberInstance(Locale("en", "IN")).format(rent)
}

private fun Property.hasListingExtras(): Boolean {
    return propertyType.isNotBlank() || preferredTenant.isNotBlank() || parking.isNotBlank() ||
        balcony.isNotBlank() || totalFloors.isNotBlank() || leaseDuration.isNotBlank() ||
        securityDeposit > 0 || maintenanceCharges > 0 || availableFrom > 0 ||
        electricityIncluded || waterIncluded || kitchenAvailable || wifiAvailable ||
        liftAvailable || powerBackup || gatedSociety || petFriendly || smokingAllowed
}

@Composable
fun AmenitiesSection(property: Property) {
    val specs = buildList {
        if (property.propertyType.isNotBlank()) add("Type" to property.propertyType)
        if (property.preferredTenant.isNotBlank()) add("Preferred Tenant" to property.preferredTenant)
        if (property.parking.isNotBlank()) add("Parking" to property.parking)
        if (property.balcony.isNotBlank()) add("Balcony" to property.balcony)
        if (property.totalFloors.isNotBlank()) add("Total Floors" to property.totalFloors)
        if (property.securityDeposit > 0) add("Security Deposit" to "₹${formatRent(property.securityDeposit)}")
        if (property.maintenanceCharges > 0) add("Maintenance" to "₹${formatRent(property.maintenanceCharges)}")
        if (property.leaseDuration.isNotBlank()) add("Lease Duration" to property.leaseDuration)
        if (property.availableFrom > 0) add("Available From" to formatAvailableFrom(property.availableFrom))
    }
    val amenities = buildList {
        if (property.electricityIncluded) add("Electricity")
        if (property.waterIncluded) add("Water")
        if (property.kitchenAvailable) add("Kitchen")
        if (property.wifiAvailable) add("WiFi")
        if (property.liftAvailable) add("Lift")
        if (property.powerBackup) add("Power Backup")
        if (property.gatedSociety) add("Gated Society")
        if (property.petFriendly) add("Pet Friendly")
        if (property.smokingAllowed) add("Smoking Allowed")
    }

    SectionCard {
        specs.forEach { (label, value) ->
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 6.dp),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(label, color = Color(0xFF6E675C), fontSize = 14.sp)
                Text(
                    value,
                    color = Color(0xFF2B2A26),
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }
        if (amenities.isNotEmpty()) {
            Spacer(modifier = Modifier.height(12.dp))
            Text(
                text = "INCLUDED",
                color = Color(0xFF6E675C),
                fontSize = 12.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 1.sp
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = amenities.joinToString("   •   "),
                color = Color(0xFF2B2A26),
                fontSize = 14.sp,
                lineHeight = 24.sp
            )
        }
    }
}

private fun formatAvailableFrom(millis: Long): String {
    return SimpleDateFormat("dd MMM yyyy", Locale.getDefault()).format(Date(millis))
}

private fun bookingMessage(result: BookingResult): String = when (result) {
    BookingResult.Success -> "Applied Successfully!"
    BookingResult.AlreadyBooked -> "You have already booked this property"
    BookingResult.CannotBookOwnProperty -> "You cannot book your own property"
    BookingResult.PropertyUnavailable -> "This property is no longer available"
    BookingResult.PropertyNotFound -> "This property no longer exists"
    BookingResult.NotAuthenticated -> "Please sign in to book this property"
    is BookingResult.Failure -> "Failed to apply. Please try again"
}
