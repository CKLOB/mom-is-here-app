Pod::Spec.new do |s|
  s.name           = 'CheckInCall'
  s.version        = '1.0.0'
  s.summary        = '엄마 안부 전화 수신 화면(PushKit VoIP + CallKit)'
  s.description    = '서버가 보내는 VoIP 푸시를 받아 전화가 온 것처럼 시스템 수신 화면을 띄운다.'
  s.license        = 'MIT'
  s.author         = 'CKLOB'
  s.homepage       = 'https://github.com/CKLOB/mom-is-here-app'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'

  s.dependency 'Expo'
  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = '**/*.{h,m,swift}'
end
