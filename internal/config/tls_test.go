package config

import (
	"testing"
	"time"

	"github.com/lwmacct/260614-go-pkg-tlsreload/pkg/tlsreload"
	"github.com/stretchr/testify/require"
)

func TestConfigValidateTLS(t *testing.T) {
	tests := []struct {
		name    string
		cfg     Config
		wantErr bool
	}{
		{
			name: "disabled by default",
		},
		{
			name: "disabled ignores empty certificates",
			cfg: Config{
				Server: Server{
					HTTP: ServerHTTP{
						TLS: ServerHTTPTLS{},
					},
				},
			},
		},
		{
			name: "certificate source with default",
			cfg: Config{
				Server: Server{
					HTTP: ServerHTTP{
						TLS: ServerHTTPTLS{
							Enabled:            true,
							DefaultCertificate: "default",
							Certificates: []tlsreload.CertificateSource{
								{ID: "default", Certificate: "cert.pem", PrivateKey: "key.pem"},
							},
							PollInterval: time.Second,
						},
					},
				},
			},
		},
		{
			name: "certificate without private key rejected",
			cfg: Config{
				Server: Server{
					HTTP: ServerHTTP{
						TLS: ServerHTTPTLS{
							Enabled:            true,
							DefaultCertificate: "default",
							Certificates: []tlsreload.CertificateSource{
								{ID: "default", Certificate: "cert.pem"},
							},
						},
					},
				},
			},
			wantErr: true,
		},
		{
			name: "files mode negative poll interval rejected",
			cfg: Config{
				Server: Server{
					HTTP: ServerHTTP{
						TLS: ServerHTTPTLS{
							Enabled:            true,
							DefaultCertificate: "default",
							Certificates: []tlsreload.CertificateSource{
								{ID: "default", Certificate: "cert.pem", PrivateKey: "key.pem"},
							},
							PollInterval: -time.Second,
						},
					},
				},
			},
			wantErr: true,
		},
		{
			name: "zero poll interval is valid",
			cfg: Config{
				Server: Server{
					HTTP: ServerHTTP{
						TLS: ServerHTTPTLS{
							Enabled:            true,
							DefaultCertificate: "default",
							Certificates: []tlsreload.CertificateSource{
								{ID: "default", Certificate: "cert.pem", PrivateKey: "key.pem"},
							},
							PollInterval: 0,
						},
					},
				},
			},
		},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			err := test.cfg.Validate()
			if test.wantErr {
				require.Error(t, err)
				return
			}
			require.NoError(t, err)
		})
	}
}
