package server

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/avatar-workshop/radar/internal/model"
	"github.com/avatar-workshop/radar/internal/store"
)

func TestHTTPHandlers(t *testing.T) {
	st, err := store.New("", true)
	if err != nil {
		t.Fatalf("failed to init store: %v", err)
	}
	h := NewHandler(st)

	// 1. Overview
	req := httptest.NewRequest(http.MethodGet, "/api/v1/overview", nil)
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("GET /api/v1/overview status = %d; want 200", rec.Code)
	}
	var overview model.Overview
	if err := json.NewDecoder(rec.Body).Decode(&overview); err != nil {
		t.Fatalf("failed to decode overview: %v", err)
	}
	if overview.ActiveDevices == 0 || overview.TotalSignals == 0 {
		t.Fatalf("expected seeded overview data")
	}

	// 2. Classify
	body := bytes.NewBufferString(`{"domain":"api.github.com"}`)
	req = httptest.NewRequest(http.MethodPost, "/api/v1/classify", body)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("POST /api/v1/classify status = %d; want 200", rec.Code)
	}

	// 3. Ingest MikroTik log
	ingestBody := bytes.NewBufferString(`{"router":"rb5009-test","rawLog":"dns,packet query from 192.168.88.99: #501 api.github.com. A"}`)
	req = httptest.NewRequest(http.MethodPost, "/api/v1/ingest", ingestBody)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("POST /api/v1/ingest status = %d; want 200", rec.Code)
	}

	// 4. Reject empty classify input
	badBody := bytes.NewBufferString(`{"domain":""}`)
	req = httptest.NewRequest(http.MethodPost, "/api/v1/classify", badBody)
	rec = httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for empty domain, got %d", rec.Code)
	}
}
