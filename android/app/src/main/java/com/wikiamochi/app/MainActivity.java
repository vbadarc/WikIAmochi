package com.wikiamochi.app;

import android.content.pm.ApplicationInfo;
import android.content.res.AssetFileDescriptor;
import android.net.Uri;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.system.Os;
import android.util.Log;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

import java.io.BufferedInputStream;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends BridgeActivity {
    private static final String TAG = "WikIAmochiZIM";
    private static final String ZIM_FILE_NAME = "vikidia_es_all_maxi_2026-09.zim";
    private static final String ZIM_DOWNLOAD_URL = "https://github.com/vbadarc/WikIAmochi/releases/download/v1.0.0-zim/vikidia_es_all_maxi_2026-09.zim";
    private static final long MIN_VALID_ZIM_BYTES = 50_000_000L;

    private AssetFileDescriptor zimAssetFd = null;
    private ParcelFileDescriptor zimParcelFd = null;
    private long zimStartOffset = 0;
    private long zimTotalLength = 0;
    private String zimAccessMode = "NOT_DOWNLOADED";

    private volatile boolean isDownloadingZim = false;
    private volatile boolean cancelDownloadRequested = false;
    private volatile long downloadProgressBytes = 0;
    private volatile long downloadTotalBytes = 0;
    private volatile int downloadPercent = 0;
    private volatile String downloadError = "";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        initZimDescriptor();
        installZimRangeInterceptor();
    }

    private synchronized void closeZimDescriptors() {
        try {
            if (zimAssetFd != null) {
                zimAssetFd.close();
                zimAssetFd = null;
            }
            if (zimParcelFd != null) {
                zimParcelFd.close();
                zimParcelFd = null;
            }
        } catch (Exception ignored) {
        }
        zimParcelFd = null;
        zimAssetFd = null;
        zimStartOffset = 0;
        zimTotalLength = 0;
        zimAccessMode = "NOT_DOWNLOADED";
    }

    private synchronized void initZimDescriptor() {
        if (zimParcelFd != null && zimTotalLength > 0) return;
        long t0 = System.currentTimeMillis();

        // 1. Comprobar primero si existe el paquete descargado en filesDir (Descarga bajo demanda)
        try {
            File localFile = new File(getFilesDir(), ZIM_FILE_NAME);
            if (localFile.exists() && localFile.length() >= MIN_VALID_ZIM_BYTES) {
                zimParcelFd = ParcelFileDescriptor.open(localFile, ParcelFileDescriptor.MODE_READ_ONLY);
                zimStartOffset = 0;
                zimTotalLength = localFile.length();
                zimAccessMode = "B_FILESDIR_LOCAL";
                Log.i(TAG, "[MODO_ZIM_ACTIVO] " + zimAccessMode + " (Paquete offline local). Size="
                        + zimTotalLength + " bytes, Tiempo=" + (System.currentTimeMillis() - t0) + " ms");
                return;
            }
        } catch (Exception e) {
            Log.w(TAG, "Error abriendo ZIM local en filesDir: " + e.getMessage());
        }

        // 2. Compatibilidad opcional si en alguna build estuviera empaquetado en assets
        try {
            zimAssetFd = getAssets().openFd(ZIM_FILE_NAME);
            zimParcelFd = zimAssetFd.getParcelFileDescriptor();
            zimStartOffset = zimAssetFd.getStartOffset();
            zimTotalLength = zimAssetFd.getLength();
            zimAccessMode = "A2_DIRECT_ASSET_FD";
            Log.i(TAG, "[MODO_ZIM_ACTIVO] " + zimAccessMode + " (Lectura directa desde assets). Size="
                    + zimTotalLength + " bytes, Offset=" + zimStartOffset + ", Tiempo=" + (System.currentTimeMillis() - t0) + " ms");
            return;
        } catch (Exception ignored) {
            zimAccessMode = "NOT_DOWNLOADED";
            zimTotalLength = 0;
        }
    }

    private String escapeJson(String input) {
        if (input == null) return "";
        return input.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", " ")
                .replace("\r", " ");
    }

    private String buildStatusJson() {
        boolean downloaded = (zimParcelFd != null && zimTotalLength >= MIN_VALID_ZIM_BYTES);
        if (!downloaded) {
            File localFile = new File(getFilesDir(), ZIM_FILE_NAME);
            if (localFile.exists() && localFile.length() >= MIN_VALID_ZIM_BYTES) {
                initZimDescriptor();
                downloaded = (zimParcelFd != null && zimTotalLength >= MIN_VALID_ZIM_BYTES);
            }
        }
        return "{"
                + "\"name\":\"" + ZIM_FILE_NAME + "\","
                + "\"size\":" + zimTotalLength + ","
                + "\"mode\":\"" + zimAccessMode + "\","
                + "\"downloaded\":" + downloaded + ","
                + "\"downloading\":" + isDownloadingZim + ","
                + "\"progress\":" + downloadPercent + ","
                + "\"downloadedBytes\":" + downloadProgressBytes + ","
                + "\"totalBytes\":" + downloadTotalBytes + ","
                + "\"error\":\"" + escapeJson(downloadError) + "\""
                + "}";
    }

    private WebResourceResponse jsonResponse(int statusCode, String reason, String jsonBody) {
        byte[] bytes = jsonBody.getBytes(StandardCharsets.UTF_8);
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "https://localhost");
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse("application/json", "UTF-8", statusCode, reason,
                headers, new ByteArrayInputStream(bytes));
    }

    private synchronized void startZimDownloadAsync() {
        if (isDownloadingZim) return;
        initZimDescriptor();
        if (zimParcelFd != null && zimTotalLength >= MIN_VALID_ZIM_BYTES) {
            downloadPercent = 100;
            downloadError = "";
            return;
        }

        isDownloadingZim = true;
        cancelDownloadRequested = false;
        downloadProgressBytes = 0;
        downloadTotalBytes = 0;
        downloadPercent = 0;
        downloadError = "";

        new Thread(() -> {
            File tmpFile = new File(getFilesDir(), ZIM_FILE_NAME + ".tmp");
            File finalFile = new File(getFilesDir(), ZIM_FILE_NAME);
            HttpURLConnection conn = null;
            try {
                if (tmpFile.exists()) tmpFile.delete();

                String currentUrl = ZIM_DOWNLOAD_URL;
                int redirects = 0;
                while (redirects < 6) {
                    if (cancelDownloadRequested) throw new InterruptedException("Descarga cancelada por el usuario.");
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setInstanceFollowRedirects(false);
                    conn.setRequestProperty("User-Agent", "WikIAmochi-Android/1.0");
                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_TEMP
                            || code == HttpURLConnection.HTTP_MOVED_PERM
                            || code == HttpURLConnection.HTTP_SEE_OTHER
                            || code == 307 || code == 308) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        conn = null;
                        if (location == null || location.isEmpty()) {
                            throw new RuntimeException("Redirección sin destino válido.");
                        }
                        currentUrl = new URL(url, location).toString();
                        redirects++;
                        continue;
                    }
                    if (code != HttpURLConnection.HTTP_OK) {
                        throw new RuntimeException("No se pudo descargar el paquete (HTTP " + code + ").");
                    }
                    break;
                }

                if (conn == null) {
                    throw new RuntimeException("Demasiadas redirecciones al descargar el paquete.");
                }

                long contentLen = conn.getContentLengthLong();
                if (contentLen <= 0) {
                    String lenHeader = conn.getHeaderField("Content-Length");
                    if (lenHeader != null) {
                        try {
                            contentLen = Long.parseLong(lenHeader);
                        } catch (NumberFormatException ignored) {}
                    }
                }
                downloadTotalBytes = contentLen;

                try (InputStream is = new BufferedInputStream(conn.getInputStream(), 65536);
                     FileOutputStream fos = new FileOutputStream(tmpFile)) {
                    byte[] buffer = new byte[65536];
                    int read;
                    long total = 0;
                    while ((read = is.read(buffer)) != -1) {
                        if (cancelDownloadRequested) {
                            throw new InterruptedException("Descarga cancelada por el usuario.");
                        }
                        fos.write(buffer, 0, read);
                        total += read;
                        downloadProgressBytes = total;
                        if (contentLen > 0) {
                            downloadPercent = (int) Math.min(99, (total * 100L) / contentLen);
                        }
                    }
                    fos.flush();
                }

                if (tmpFile.length() < MIN_VALID_ZIM_BYTES) {
                    throw new RuntimeException("El paquete descargado está incompleto o corrupto.");
                }

                if (finalFile.exists()) finalFile.delete();
                if (!tmpFile.renameTo(finalFile)) {
                    throw new RuntimeException("No se pudo guardar el paquete en el almacenamiento interno.");
                }

                initZimDescriptor();
                downloadPercent = 100;
                downloadError = "";
                Log.i(TAG, "Paquete ZIM offline descargado e inicializado con éxito: " + finalFile.length() + " bytes.");
            } catch (InterruptedException ie) {
                downloadError = "Descarga cancelada.";
                if (tmpFile.exists()) tmpFile.delete();
            } catch (Exception e) {
                Log.e(TAG, "Error descargando paquete ZIM: " + e.getMessage(), e);
                downloadError = e.getMessage() != null ? e.getMessage() : "Error de conexión al descargar el paquete.";
                if (tmpFile.exists()) tmpFile.delete();
            } finally {
                if (conn != null) conn.disconnect();
                isDownloadingZim = false;
            }
        }, "WikIAmochi-ZimDownloader").start();
    }

    private synchronized boolean deleteLocalZimPackage() {
        if (isDownloadingZim) {
            cancelDownloadRequested = true;
        }
        closeZimDescriptors();
        boolean deleted = true;
        File localFile = new File(getFilesDir(), ZIM_FILE_NAME);
        if (localFile.exists()) {
            deleted = localFile.delete();
        }
        File tmpFile = new File(getFilesDir(), ZIM_FILE_NAME + ".tmp");
        if (tmpFile.exists()) {
            tmpFile.delete();
        }
        downloadProgressBytes = 0;
        downloadTotalBytes = 0;
        downloadPercent = 0;
        downloadError = "";
        return deleted;
    }

    private void installZimRangeInterceptor() {
        if (getBridge() == null) return;
        getBridge().setWebViewClient(new BridgeWebViewClient(getBridge()) {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri != null && "localhost".equals(uri.getHost())) {
                    String path = uri.getPath();
                    if ("/__zim_meta__".equals(path) || "/__zim_download_status__".equals(path)) {
                        return jsonResponse(200, "OK", buildStatusJson());
                    } else if ("/__zim_download_start__".equals(path)) {
                        startZimDownloadAsync();
                        return jsonResponse(200, "OK", buildStatusJson());
                    } else if ("/__zim_download_cancel__".equals(path)) {
                        cancelDownloadRequested = true;
                        return jsonResponse(200, "OK", buildStatusJson());
                    } else if ("/__zim_delete__".equals(path)) {
                        boolean ok = deleteLocalZimPackage();
                        return jsonResponse(200, "OK", "{\"deleted\":" + ok + ",\"status\":" + buildStatusJson() + "}");
                    } else if ("/__zim_slice__".equals(path)) {
                        initZimDescriptor();
                        if (zimParcelFd == null || zimTotalLength <= 0) {
                            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                                    null, new ByteArrayInputStream(new byte[0]));
                        }
                        try {
                            String offStr = uri.getQueryParameter("offset");
                            String lenStr = uri.getQueryParameter("length");
                            if (offStr == null || lenStr == null) {
                                return new WebResourceResponse("text/plain", "UTF-8", 400, "Bad Request",
                                        null, new ByteArrayInputStream("Missing parameters".getBytes(StandardCharsets.UTF_8)));
                            }
                            long offset = Long.parseLong(offStr);
                            int length = Integer.parseInt(lenStr);

                            final int MAX_SLICE_BYTES = 1024 * 1024; // 1 MB
                            if (offset < 0 || length <= 0 || length > MAX_SLICE_BYTES || offset >= zimTotalLength || (offset + length) < 0) {
                                boolean isDebug = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
                                if (isDebug) {
                                    Log.w(TAG, "Petición a __zim_slice__ rechazada por límites: offset=" + offset + ", length=" + length);
                                }
                                return new WebResourceResponse("text/plain", "UTF-8", 400, "Bad Request",
                                        null, new ByteArrayInputStream("Invalid offset or length".getBytes(StandardCharsets.UTF_8)));
                            }

                            int toRead = (int) Math.min((long) length, zimTotalLength - offset);
                            byte[] buffer = new byte[toRead];
                            int totalRead = 0;
                            while (totalRead < toRead) {
                                int n = Os.pread(zimParcelFd.getFileDescriptor(),
                                        buffer, totalRead, toRead - totalRead,
                                        zimStartOffset + offset + totalRead);
                                if (n <= 0) break;
                                totalRead += n;
                            }
                            Map<String, String> headers = new HashMap<>();
                            headers.put("Access-Control-Allow-Origin", "https://localhost");
                            headers.put("Content-Length", String.valueOf(totalRead));
                            return new WebResourceResponse("application/octet-stream", "binary", 200, "OK",
                                    headers, new ByteArrayInputStream(buffer, 0, totalRead));
                        } catch (NumberFormatException nfe) {
                            return new WebResourceResponse("text/plain", "UTF-8", 400, "Bad Request",
                                    null, new ByteArrayInputStream("Parameters must be numeric".getBytes(StandardCharsets.UTF_8)));
                        } catch (Exception e) {
                            Log.e(TAG, "Error en __zim_slice__: " + e.getMessage());
                            return new WebResourceResponse("text/plain", "UTF-8", 500, "Internal Error",
                                    null, new ByteArrayInputStream(new byte[0]));
                        }
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (url != null) {
                    String scheme = url.getScheme();
                    String host = url.getHost();
                    // Bloqueo estricto de navegación del WebView:
                    // La app corre exclusivamente en https://localhost/
                    if ("https".equalsIgnoreCase(scheme) && "localhost".equalsIgnoreCase(host)) {
                        return false; // Permitir navegación interna de la SPA
                    }
                }
                Log.w(TAG, "Navegación externa no autorizada bloqueada en WebView: " + url);
                return true;
            }
        });
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        cancelDownloadRequested = true;
        closeZimDescriptors();
    }
}
