import java.net.URI

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
}

val gwsMcpPublicUrl = providers.gradleProperty("gwsMcpPublicUrl").orElse("").get().trimEnd('/')
if (gwsMcpPublicUrl.isNotBlank()) {
    val mcpUri = URI(gwsMcpPublicUrl)
    require(mcpUri.scheme == "https" && mcpUri.host != null && mcpUri.userInfo == null &&
        mcpUri.query == null && mcpUri.fragment == null &&
        (mcpUri.path.isNullOrEmpty() || mcpUri.path == "/")) {
        "gwsMcpPublicUrl must be an HTTPS origin without path, query, or credentials"
    }
}

android {
    namespace = "school.greenwood.plus"
    compileSdk = 37

    defaultConfig {
        applicationId = "school.greenwood.plus"
        minSdk = 26
        targetSdk = 36
<<<<<<< HEAD
        versionCode = 133
        versionName = "0.10.4-beta.2"
        buildConfigField("String", "GWS_MCP_PUBLIC_URL", "\"$gwsMcpPublicUrl\"")
=======
<<<<<<< HEAD
        versionCode = 120
        versionName = "0.10.0"
        buildConfigField("String", "GWS_MCP_PUBLIC_URL", "\"$gwsMcpPublicUrl\"")
=======
        versionCode = 131
        versionName = "0.10.3-beta.1"
>>>>>>> origin/main
>>>>>>> origin/main
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    signingConfigs {
        getByName("debug") {
            val legacy = file("${System.getProperty("user.home")}/.android/debug.keystore")
            if (legacy.exists()) {
                storeFile = legacy
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("debug")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }
}


dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2026.09.00")
    implementation(composeBom)

    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("io.github.kyant0:backdrop:1.0.0")
    implementation("io.github.kyant0:capsule:2.1.1")
    // Expressive loading indicators are not exposed by the stable BOM version.
    implementation("androidx.compose.material3:material3:1.5.0-alpha29")
    // Icônes : ensemble étendu, gelé par AndroidX depuis 1.7.8 — hors BOM.
    implementation("androidx.compose.material:material-icons-extended:1.7.8")
    debugImplementation("androidx.compose.ui:ui-tooling")

    implementation("androidx.core:core-ktx:1.19.0")
    implementation("androidx.activity:activity-compose:1.12.4")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.11.0")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.11.0")
    implementation("androidx.navigation:navigation-compose:2.10.1")
    implementation("androidx.datastore:datastore-preferences:1.2.1")

    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.11.0")
    implementation("com.squareup.retrofit2:retrofit:3.0.0")
    implementation("com.squareup.retrofit2:converter-scalars:3.0.0")
    implementation("com.squareup.okhttp3:okhttp:5.5.0")

    implementation("io.coil-kt.coil3:coil-compose:3.6.3")
    implementation("io.coil-kt.coil3:coil-network-okhttp:3.6.3")

    testImplementation("junit:junit:4.13.2")
    // Serveur HTTP local pour les tests de téléchargement (issues #141).
    testImplementation("com.squareup.okhttp3:mockwebserver:5.5.0")
    // Tests instrumentés : Keystore, DataStore de session (issues #138–#140).
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test:core:1.7.0")
    androidTestImplementation(composeBom)
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
    // Keep the tested app's strict runtime constraints compatible with AndroidX Test 1.7.
    debugImplementation("androidx.concurrent:concurrent-futures:1.2.0")
}
