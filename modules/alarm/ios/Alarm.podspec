Pod::Spec.new do |s|
  s.name           = 'Alarm'
  s.version        = '1.0.0'
  s.summary        = 'AlarmKit으로 말로 맞춘 알람 울리기'
  s.description    = 'iOS 26 이상에서 AlarmKit으로 앱이 꺼져 있어도 제시간에 울리는 알람을 맞추고 지운다.'
  s.license        = 'MIT'
  s.author         = 'CKLOB'
  s.homepage       = 'https://github.com/CKLOB/mom-is-here-app'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'
  s.weak_frameworks = 'AlarmKit'

  s.dependency 'Expo'
  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }

  s.source_files = '**/*.{h,m,swift}'
end
